const { createSmartHomeServer } = require("./app");

const PORT = Number(process.env.PORT || 3001);

async function main() {
  const instance = await createSmartHomeServer({
    sensorIntervalMs: 2000,
    autoBatchThreshold: 20,
    autoStartSimulation: true,
  });

  instance.server.listen(PORT, () => {
    const net = instance.blockchainBridge.getNetworkInfo();
    console.log("======================================================");
    console.log(`Smart Home Digital Twin Backend listening on :${PORT}`);
    console.log(`REST API  : http://localhost:${PORT}/api/state`);
    console.log(`WebSocket : ws://localhost:${PORT}`);
    console.log(`Blockchain: ${net.network} (${net.contractAddress})`);
    console.log("======================================================");
  });

  const shutdown = async () => {
    console.log("\nShutting down Smart Home Backend...");
    await instance.close();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("Failed to start backend:", err);
  process.exit(1);
});
