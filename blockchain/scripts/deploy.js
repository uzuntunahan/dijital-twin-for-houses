const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

const ROLE_MAP = {
  GUEST: 1,
  RESIDENT: 2,
  ADMIN: 3,
};

async function main() {
  const [adminSigner, residentSigner, guestSigner] = await hre.ethers.getSigners();

  console.log("Deploying SmartBuildingTwin with ADMIN:", adminSigner.address);
  const Factory = await hre.ethers.getContractFactory("SmartBuildingTwin");
  const contract = await Factory.deploy();
  await contract.waitForDeployment();

  const contractAddress = await contract.getAddress();
  console.log("SmartBuildingTwin deployed to:", contractAddress);

  // Assign RESIDENT and GUEST roles to dedicated wallets
  const txResident = await contract.setRole(residentSigner.address, ROLE_MAP.RESIDENT);
  await txResident.wait();

  const txGuest = await contract.setRole(guestSigner.address, ROLE_MAP.GUEST);
  await txGuest.wait();

  // Synchronize device minRole rules from shared/houseConfig.json
  const houseConfigPath = path.resolve(__dirname, "../../shared/houseConfig.json");
  if (fs.existsSync(houseConfigPath)) {
    const houseConfig = JSON.parse(fs.readFileSync(houseConfigPath, "utf8"));
    for (const device of houseConfig.devices || []) {
      const numericRole = ROLE_MAP[device.minRole] || ROLE_MAP.RESIDENT;
      const tx = await contract.setDeviceMinRole(device.id, numericRole);
      await tx.wait();
    }
    console.log(`Synchronized RBAC rules for ${(houseConfig.devices || []).length} devices.`);
  }

  // Export ABI for backend consumption
  const artifact = await hre.artifacts.readArtifact("SmartBuildingTwin");
  const abiDir = path.resolve(__dirname, "../abi");
  fs.mkdirSync(abiDir, { recursive: true });
  fs.writeFileSync(
    path.join(abiDir, "SmartBuildingTwin.json"),
    JSON.stringify(
      {
        contractName: "SmartBuildingTwin",
        abi: artifact.abi,
      },
      null,
      2
    )
  );

  // Export active deployment metadata
  const network = await hre.ethers.provider.getNetwork();
  const deployedDir = path.resolve(__dirname, "../deployed");
  fs.mkdirSync(deployedDir, { recursive: true });

  const deploymentInfo = {
    network: hre.network.name,
    chainId: Number(network.chainId),
    contractAddress,
    deployedAt: new Date().toISOString(),
    accounts: {
      ADMIN: adminSigner.address,
      RESIDENT: residentSigner.address,
      GUEST: guestSigner.address,
    },
    abi: artifact.abi,
  };

  fs.writeFileSync(
    path.join(deployedDir, "contractInfo.json"),
    JSON.stringify(deploymentInfo, null, 2)
  );

  console.log("Exported ABI -> blockchain/abi/SmartBuildingTwin.json");
  console.log("Exported deployment info -> blockchain/deployed/contractInfo.json");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
