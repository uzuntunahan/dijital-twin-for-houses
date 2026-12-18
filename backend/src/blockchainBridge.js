const fs = require("fs");
const path = require("path");
const { performance } = require("perf_hooks");
const { ethers } = require("ethers");

const ROLE_MAP = {
  GUEST: 1,
  RESIDENT: 2,
  ADMIN: 3,
};

async function isRpcReachable(rpcUrl, timeoutMs = 1200) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "eth_chainId",
        params: [],
      }),
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

function loadContractArtifact() {
  const blockchainDir = path.resolve(__dirname, "../../blockchain");
  const fullArtifactPath = path.join(
    blockchainDir,
    "artifacts/contracts/SmartBuildingTwin.sol/SmartBuildingTwin.json"
  );
  if (fs.existsSync(fullArtifactPath)) {
    return JSON.parse(fs.readFileSync(fullArtifactPath, "utf8"));
  }
  throw new Error(
    `Compiled SmartBuildingTwin artifact not found at ${fullArtifactPath}. Run 'npm test' in blockchain/ first.`
  );
}

async function configureRolesAndDevices(contract, signers, houseConfig) {
  const { ADMIN, RESIDENT, GUEST } = signers;
  const adminContract = contract.connect(ADMIN);

  const curResidentRole = Number(await adminContract.roles(await RESIDENT.getAddress()));
  if (curResidentRole !== ROLE_MAP.RESIDENT) {
    const tx1 = await adminContract.setRole(await RESIDENT.getAddress(), ROLE_MAP.RESIDENT);
    await tx1.wait();
  }

  const curGuestRole = Number(await adminContract.roles(await GUEST.getAddress()));
  if (curGuestRole !== ROLE_MAP.GUEST) {
    const tx2 = await adminContract.setRole(await GUEST.getAddress(), ROLE_MAP.GUEST);
    await tx2.wait();
  }

  for (const dev of houseConfig.devices || []) {
    const expectedMin = ROLE_MAP[dev.minRole] || ROLE_MAP.RESIDENT;
    const currentMin = Number(await adminContract.getDeviceMinRole(dev.id));
    if (currentMin !== expectedMin) {
      const tx = await adminContract.setDeviceMinRole(dev.id, expectedMin);
      await tx.wait();
    }
  }
}

async function createBlockchainBridge({ houseConfig, rpcUrl } = {}) {
  const targetRpc = rpcUrl || process.env.RPC_URL || "http://127.0.0.1:8545";
  const blockchainDir = path.resolve(__dirname, "../../blockchain");
  const deployedInfoPath = path.join(blockchainDir, "deployed/contractInfo.json");

  let networkName = "hardhat-local";
  let contract = null;
  let contractAddress = null;
  let signers = {};
  let txQueue = Promise.resolve();

  const enqueueTx = (fn) => {
    const next = txQueue.then(fn);
    txQueue = next.catch(() => {});
    return next;
  };

  const rpcOnline = await isRpcReachable(targetRpc);

  if (rpcOnline) {
    // Mode 1: Connect to live Hardhat JSON-RPC node (127.0.0.1:8545)
    const provider = new ethers.JsonRpcProvider(targetRpc);
    const adminSigner = await provider.getSigner(0);
    const residentSigner = await provider.getSigner(1);
    const guestSigner = await provider.getSigner(2);
    signers = { ADMIN: adminSigner, RESIDENT: residentSigner, GUEST: guestSigner };

    const artifact = loadContractArtifact();
    let reusedExisting = false;

    if (fs.existsSync(deployedInfoPath)) {
      try {
        const info = JSON.parse(fs.readFileSync(deployedInfoPath, "utf8"));
        if (info.contractAddress) {
          const code = await provider.getCode(info.contractAddress);
          if (code && code !== "0x") {
            contractAddress = info.contractAddress;
            contract = new ethers.Contract(contractAddress, artifact.abi, adminSigner);
            reusedExisting = true;
          }
        }
      } catch {
        reusedExisting = false;
      }
    }

    if (!reusedExisting) {
      const factory = new ethers.ContractFactory(
        artifact.abi,
        artifact.bytecode,
        adminSigner
      );
      contract = await factory.deploy();
      await contract.waitForDeployment();
      contractAddress = await contract.getAddress();
    }

    await configureRolesAndDevices(contract, signers, houseConfig);
    networkName = "hardhat-local";
  } else {
    // Mode 2: Embedded in-process Hardhat EVM (works zero-config in a single terminal)
    const localHardhatDir = path.join(blockchainDir, ".hardhat-local");
    fs.mkdirSync(localHardhatDir, { recursive: true });
    process.env.APPDATA = localHardhatDir;
    process.env.LOCALAPPDATA = localHardhatDir;
    process.env.HARDHAT_CONFIG = path.join(blockchainDir, "hardhat.config.js");

    const hre = require(path.join(blockchainDir, "node_modules/hardhat"));
    const [adminSigner, residentSigner, guestSigner] = await hre.ethers.getSigners();
    signers = { ADMIN: adminSigner, RESIDENT: residentSigner, GUEST: guestSigner };

    const Factory = await hre.ethers.getContractFactory("SmartBuildingTwin");
    contract = await Factory.deploy();
    await contract.waitForDeployment();
    contractAddress = await contract.getAddress();

    await configureRolesAndDevices(contract, signers, houseConfig);
    networkName = "hardhat-local";
  }

  const commitLatenciesMs = [];

  function getSignerForRole(role) {
    return signers[role] || signers.GUEST;
  }

  return {
    getNetworkInfo() {
      return {
        network: networkName,
        contractAddress,
      };
    },

    getAvgCommitLatencyMs() {
      if (!commitLatenciesMs.length) {
        return 0;
      }
      const sum = commitLatenciesMs.reduce((a, b) => a + b, 0);
      return Number((sum / commitLatenciesMs.length).toFixed(1));
    },

    async storeBatchHash(batchId, sha256Hash, recordCount) {
      return enqueueTx(async () => {
        const t0 = performance.now();
        const tx = await contract
          .connect(signers.ADMIN)
          .storeBatchHash(batchId, sha256Hash, recordCount);
        const receipt = await tx.wait();
        const elapsed = performance.now() - t0;
        commitLatenciesMs.push(elapsed);
        if (commitLatenciesMs.length > 50) {
          commitLatenciesMs.shift();
        }
        return {
          txHash: receipt.hash,
          gasUsed: receipt.gasUsed.toString(),
          latencyMs: Number(elapsed.toFixed(1)),
        };
      });
    },

    async verifyBatchHash(batchId, currentSha256Hash) {
      const verified = await contract.verifyBatchHash(batchId, currentSha256Hash);
      const onChainHash = await contract.batchHashes(batchId);
      return {
        verified: Boolean(verified),
        expectedHash: onChainHash,
      };
    },

    async logCriticalCommand({ deviceId, action, role }) {
      return enqueueTx(async () => {
        const signer = getSignerForRole(role);
        const t0 = performance.now();
        const tx = await contract
          .connect(signer)
          .logCriticalCommand(deviceId, action, role);
        const receipt = await tx.wait();
        const elapsed = performance.now() - t0;
        commitLatenciesMs.push(elapsed);
        if (commitLatenciesMs.length > 50) {
          commitLatenciesMs.shift();
        }
        return {
          txHash: receipt.hash,
          gasUsed: receipt.gasUsed.toString(),
          latencyMs: Number(elapsed.toFixed(1)),
        };
      });
    },

    async checkOnChainDeviceAccess(role, minRole) {
      const signer = getSignerForRole(role);
      const addr = await signer.getAddress();
      const numericMin = ROLE_MAP[minRole] || ROLE_MAP.GUEST;
      return Boolean(await contract.hasAccess(addr, numericMin));
    },
  };
}

module.exports = {
  createBlockchainBridge,
  ROLE_MAP,
};
