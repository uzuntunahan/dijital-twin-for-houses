const crypto = require("crypto");
const { expect } = require("chai");
const hre = require("hardhat");

function sha256Bytes32(obj) {
  return "0x" + crypto.createHash("sha256").update(JSON.stringify(obj)).digest("hex");
}

describe("SmartBuildingTwin", function () {
  async function deployFixture() {
    const [admin, resident, guest, outsider] = await hre.ethers.getSigners();
    const Factory = await hre.ethers.getContractFactory("SmartBuildingTwin");
    const contract = await Factory.deploy();
    await contract.waitForDeployment();

    await (await contract.setRole(resident.address, 2)).wait(); // RESIDENT
    await (await contract.setRole(guest.address, 1)).wait(); // GUEST

    return { contract, admin, resident, guest, outsider };
  }

  describe("1. RBAC (Role-Based Access Control)", function () {
    it("assigns ADMIN role to deployer and configures RESIDENT and GUEST properly", async function () {
      const { contract, admin, resident, guest, outsider } = await deployFixture();

      expect(await contract.roles(admin.address)).to.equal(3);
      expect(await contract.roles(resident.address)).to.equal(2);
      expect(await contract.roles(guest.address)).to.equal(1);
      expect(await contract.roles(outsider.address)).to.equal(0);

      expect(await contract.hasAccess(admin.address, 3)).to.equal(true);
      expect(await contract.hasAccess(resident.address, 3)).to.equal(false);
      expect(await contract.hasAccess(guest.address, 1)).to.equal(true);
    });

    it("prevents non-ADMIN accounts from modifying roles or demoting owner", async function () {
      const { contract, admin, resident, guest } = await deployFixture();

      await expect(
        contract.connect(resident).setRole(guest.address, 3)
      ).to.be.revertedWith("RBAC: Insufficient role");

      await expect(
        contract.connect(admin).setRole(admin.address, 2)
      ).to.be.revertedWith("RBAC: Cannot demote owner");
    });
  });

  describe("2. Hybrid Off-Chain Batch Integrity & Tamper Detection", function () {
    it("stores SHA-256 batch hash and detects any single-field off-chain tampering", async function () {
      const { contract, resident } = await deployFixture();

      const originalBatch = [
        { room: "living_room", temperature: 23.4, smoke: 22 },
        { room: "kitchen", temperature: 24.1, smoke: 30 },
      ];
      const originalHash = sha256Bytes32(originalBatch);

      await expect(contract.connect(resident).storeBatchHash(1, originalHash, 2))
        .to.emit(contract, "BatchHashStored");

      // Intact verification -> true
      expect(await contract.verifyBatchHash(1, originalHash)).to.equal(true);

      // Tampered off-chain SQLite record (temperature changed from 23.4 to 19.0) -> false
      const tamperedBatch = [
        { room: "living_room", temperature: 19.0, smoke: 22 },
        { room: "kitchen", temperature: 24.1, smoke: 30 },
      ];
      const tamperedHash = sha256Bytes32(tamperedBatch);

      expect(await contract.verifyBatchHash(1, tamperedHash)).to.equal(false);
    });

    it("rejects duplicate batch IDs and unauthorized GUEST batch commits", async function () {
      const { contract, resident, guest } = await deployFixture();
      const sampleHash = sha256Bytes32([{ room: "bedroom", temperature: 22.0 }]);

      await expect(
        contract.connect(guest).storeBatchHash(10, sampleHash, 1)
      ).to.be.revertedWith("RBAC: Insufficient role");

      await contract.connect(resident).storeBatchHash(10, sampleHash, 1);

      await expect(
        contract.connect(resident).storeBatchHash(10, sampleHash, 1)
      ).to.be.revertedWith("Integrity: Batch ID already sealed");
    });
  });

  describe("3. Critical Command Audit Log & Device RBAC", function () {
    it("allows ADMIN to unlock entrance_lock and rejects RESIDENT or GUEST", async function () {
      const { contract, admin, resident, guest } = await deployFixture();

      // entrance_lock defaults to ROLE_ADMIN (3)
      await expect(
        contract.connect(guest).logCriticalCommand("entrance_lock", "UNLOCKED", "GUEST")
      ).to.be.revertedWith("RBAC: Insufficient role for device");

      await expect(
        contract.connect(resident).logCriticalCommand("entrance_lock", "UNLOCKED", "RESIDENT")
      ).to.be.revertedWith("RBAC: Insufficient role for device");

      await expect(
        contract.connect(admin).logCriticalCommand("entrance_lock", "UNLOCKED", "ADMIN")
      ).to.emit(contract, "CriticalCommandLogged");

      expect(await contract.getCriticalCommandCount()).to.equal(1n);
      const [deviceId, action, roleLabel, actor] = await contract.getCriticalCommand(0);
      expect(deviceId).to.equal("entrance_lock");
      expect(action).to.equal("UNLOCKED");
      expect(roleLabel).to.equal("ADMIN");
      expect(actor).to.equal(admin.address);
    });
  });

  describe("4. Gas Savings vs. Baseline Raw String Method (Hidayat et al., 2024)", function () {
    it("achieves >90% gas savings on a 20-record sensor batch compared to storeRawString", async function () {
      const { contract, resident } = await deployFixture();

      const records = [];
      let baselineGas = 0n;

      for (let i = 0; i < 20; i++) {
        const rec = { room: "living_room", temp: 23.4, hum: 46, pwr: 24, smoke: 22, seq: i };
        records.push(rec);
        const rawPayload = `living_room|23.4|46|24|22|${i}`;
        const tx = await contract.connect(resident).storeRawString(rawPayload);
        const receipt = await tx.wait();
        baselineGas += receipt.gasUsed;
      }

      const batchHash = sha256Bytes32(records);
      const hybridTx = await contract.connect(resident).storeBatchHash(99, batchHash, 20);
      const hybridReceipt = await hybridTx.wait();
      const hybridGas = hybridReceipt.gasUsed;

      const savingsRatio = Number(baselineGas - hybridGas) / Number(baselineGas);
      expect(savingsRatio).to.be.greaterThan(0.9);
    });
  });
});
