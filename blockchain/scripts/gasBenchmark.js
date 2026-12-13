const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

function buildSampleReadings(count) {
  const rooms = ["living_room", "kitchen", "bedroom", "entrance"];
  const readings = [];
  for (let i = 0; i < count; i++) {
    const room = rooms[i % rooms.length];
    readings.push({
      seq: i + 1,
      room,
      temp: Number((21.5 + (i % 5) * 0.4).toFixed(1)),
      hum: 44 + (i % 10),
      pwr: 24 + (i % 4) * 120,
      motion: i % 2 === 0 ? 1 : 0,
      smoke: 18 + (i % 7),
      ts: 1765000000 + i * 2,
    });
  }
  return readings;
}

function computeBatchSha256Hex(readings) {
  const canonical = JSON.stringify(readings);
  const digest = crypto.createHash("sha256").update(canonical).digest("hex");
  return "0x" + digest;
}

async function main() {
  const Factory = await hre.ethers.getContractFactory("SmartBuildingTwin");
  const contract = await Factory.deploy();
  await contract.waitForDeployment();

  const batchSizes = [1, 20, 50, 100];
  const results = [];
  let nextBatchId = 1;

  for (const size of batchSizes) {
    const readings = buildSampleReadings(size);

    // 1. Baseline method (Hidayat et al., 2024): write every reading as a raw string on-chain
    let baselineTotalGas = 0n;
    for (const r of readings) {
      // Compact IoT telemetry string matching paper Section IV.D
      const payload = `${r.room}|T:${r.temp}|H:${r.hum}|W:${r.pwr}|S:${r.smoke}|${r.ts}`;
      const tx = await contract.storeRawString(payload);
      const receipt = await tx.wait();
      baselineTotalGas += receipt.gasUsed;
    }

    // 2. Proposed hybrid method: seal the entire off-chain batch with a single SHA-256 digest
    const batchHash = computeBatchSha256Hex(readings);
    const hybridTx = await contract.storeBatchHash(nextBatchId++, batchHash, size);
    const hybridReceipt = await hybridTx.wait();
    const hybridGas = hybridReceipt.gasUsed;

    const savingsPercent =
      size === 1
        ? Number((((Number(baselineTotalGas) - Number(hybridGas)) / Number(baselineTotalGas)) * 100).toFixed(2))
        : Number((((Number(baselineTotalGas) - Number(hybridGas)) / Number(baselineTotalGas)) * 100).toFixed(2));

    results.push({
      recordCount: size,
      baselineGas: Number(baselineTotalGas),
      baselineAvgPerRecord: Math.round(Number(baselineTotalGas) / size),
      hybridGas: Number(hybridGas),
      savingsPercent,
    });
  }

  console.log("\n=== Gas Cost Comparison: Baseline (storeRawString) vs. Hybrid (storeBatchHash) ===");
  console.table(results);

  const outPath = path.resolve(__dirname, "../benchmark-results.json");
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        paperReferenceSingleTxGas: 57590,
        scenarios: results,
      },
      null,
      2
    )
  );
  console.log("Saved benchmark report -> blockchain/benchmark-results.json");
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
