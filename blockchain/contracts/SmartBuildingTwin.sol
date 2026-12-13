// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title SmartBuildingTwin
 * @notice Hybrid On-Chain / Off-Chain Integrity & RBAC Smart Contract for Smart Home Digital Twin.
 * @dev Addresses key limitations of Hidayat et al. (2024):
 *      1. Replaces high-gas per-reading raw string storage (`storeRawString`) with compact
 *         SHA-256 off-chain batch sealing (`storeBatchHash`) and tamper verification (`verifyBatchHash`).
 *      2. Enforces smart-contract Role-Based Access Control (RBAC: GUEST=1, RESIDENT=2, ADMIN=3).
 *      3. Keeps an immutable audit trail for critical actuator/security events (`logCriticalCommand`).
 */
contract SmartBuildingTwin {
    uint8 public constant ROLE_NONE = 0;
    uint8 public constant ROLE_GUEST = 1;
    uint8 public constant ROLE_RESIDENT = 2;
    uint8 public constant ROLE_ADMIN = 3;

    struct CriticalCommand {
        string deviceId;
        string action;
        string roleLabel;
        address actor;
        uint256 timestamp;
    }

    address public immutable owner;

    // Wallet address => RBAC role level (0..3)
    mapping(address => uint8) public roles;

    // keccak256(deviceId) => minimum required role (defaults to ROLE_RESIDENT if 0)
    mapping(bytes32 => uint8) private _deviceMinRoles;

    // batchId => SHA-256 digest of off-chain SQLite sensor batch (single 32-byte slot per batch)
    mapping(uint256 => bytes32) public batchHashes;

    // Immutable on-chain log of critical security/device commands
    CriticalCommand[] private _criticalCommands;

    // Baseline storage array replicating Hidayat et al. (2024) raw string storage for gas benchmarking
    string[] private _rawPayloads;

    event RoleUpdated(
        address indexed user,
        uint8 role,
        address indexed updatedBy,
        uint256 timestamp
    );

    event DeviceMinRoleUpdated(
        string deviceId,
        uint8 minRole,
        address indexed updatedBy
    );

    event BatchHashStored(
        uint256 indexed batchId,
        bytes32 indexed dataHash,
        uint256 recordCount,
        address indexed committer,
        uint256 timestamp
    );

    event CriticalCommandLogged(
        uint256 indexed commandId,
        string deviceId,
        string action,
        string role,
        address indexed actor,
        uint256 timestamp
    );

    event RawStringStored(
        uint256 indexed recordId,
        string payload,
        address indexed sender,
        uint256 timestamp
    );

    modifier onlyRole(uint8 minRole) {
        require(roles[msg.sender] >= minRole, "RBAC: Insufficient role");
        _;
    }

    constructor() {
        owner = msg.sender;
        roles[msg.sender] = ROLE_ADMIN;

        // Default critical device rule matching shared/houseConfig.json:
        // Exterior smart lock requires ADMIN privileges
        _deviceMinRoles[keccak256(bytes("entrance_lock"))] = ROLE_ADMIN;

        emit RoleUpdated(msg.sender, ROLE_ADMIN, msg.sender, block.timestamp);
    }

    /**
     * @notice Assigns GUEST (1), RESIDENT (2), ADMIN (3), or NONE (0) to an address.
     */
    function setRole(address user, uint8 role) external onlyRole(ROLE_ADMIN) {
        require(user != address(0), "RBAC: Zero address");
        require(role <= ROLE_ADMIN, "RBAC: Invalid role value");
        require(!(user == owner && role < ROLE_ADMIN), "RBAC: Cannot demote owner");

        roles[user] = role;
        emit RoleUpdated(user, role, msg.sender, block.timestamp);
    }

    /**
     * @notice Configures minimum RBAC role required to log critical commands for a specific device.
     */
    function setDeviceMinRole(
        string calldata deviceId,
        uint8 minRole
    ) external onlyRole(ROLE_ADMIN) {
        require(bytes(deviceId).length > 0, "Device ID required");
        require(minRole >= ROLE_GUEST && minRole <= ROLE_ADMIN, "RBAC: Invalid min role");

        _deviceMinRoles[keccak256(bytes(deviceId))] = minRole;
        emit DeviceMinRoleUpdated(deviceId, minRole, msg.sender);
    }

    /**
     * @notice Returns configured minimum role for a device (defaults to ROLE_RESIDENT if not explicitly set).
     */
    function getDeviceMinRole(string calldata deviceId) public view returns (uint8) {
        uint8 configured = _deviceMinRoles[keccak256(bytes(deviceId))];
        return configured == 0 ? ROLE_RESIDENT : configured;
    }

    /**
     * @notice Checks whether an address satisfies a minimum required role.
     */
    function hasAccess(address user, uint8 minRole) external view returns (bool) {
        return roles[user] >= minRole;
    }

    /**
     * @notice Hybrid production flow: seals an off-chain sensor batch using a single 32-byte SHA-256 hash.
     */
    function storeBatchHash(
        uint256 batchId,
        bytes32 dataHash,
        uint256 recordCount
    ) external onlyRole(ROLE_RESIDENT) {
        require(dataHash != bytes32(0), "Integrity: Empty hash");
        require(recordCount > 0, "Integrity: Zero record count");
        require(batchHashes[batchId] == bytes32(0), "Integrity: Batch ID already sealed");

        batchHashes[batchId] = dataHash;

        emit BatchHashStored(
            batchId,
            dataHash,
            recordCount,
            msg.sender,
            block.timestamp
        );
    }

    /**
     * @notice Verifies whether the current off-chain batch hash matches the immutable on-chain seal.
     * @return True if batch exists and matches `currentHash`, false if tampered or missing.
     */
    function verifyBatchHash(
        uint256 batchId,
        bytes32 currentHash
    ) external view returns (bool) {
        bytes32 stored = batchHashes[batchId];
        if (stored == bytes32(0)) {
            return false;
        }
        return stored == currentHash;
    }

    /**
     * @notice Records critical security/actuator events (e.g., smart door lock, smoke alarm) on-chain.
     */
    function logCriticalCommand(
        string calldata deviceId,
        string calldata action,
        string calldata role
    ) external {
        require(bytes(deviceId).length > 0, "Command: Empty deviceId");
        require(bytes(action).length > 0, "Command: Empty action");

        uint8 requiredRole = getDeviceMinRole(deviceId);
        require(
            roles[msg.sender] >= requiredRole,
            "RBAC: Insufficient role for device"
        );

        _criticalCommands.push(
            CriticalCommand({
                deviceId: deviceId,
                action: action,
                roleLabel: role,
                actor: msg.sender,
                timestamp: block.timestamp
            })
        );

        emit CriticalCommandLogged(
            _criticalCommands.length - 1,
            deviceId,
            action,
            role,
            msg.sender,
            block.timestamp
        );
    }

    /**
     * @notice Returns total number of critical commands recorded on-chain.
     */
    function getCriticalCommandCount() external view returns (uint256) {
        return _criticalCommands.length;
    }

    /**
     * @notice Retrieves a critical command record by index.
     */
    function getCriticalCommand(
        uint256 index
    )
        external
        view
        returns (
            string memory deviceId,
            string memory action,
            string memory roleLabel,
            address actor,
            uint256 timestamp
        )
    {
        require(index < _criticalCommands.length, "Command: Index out of bounds");
        CriticalCommand storage cmd = _criticalCommands[index];
        return (cmd.deviceId, cmd.action, cmd.roleLabel, cmd.actor, cmd.timestamp);
    }

    /**
     * @notice BASELINE BENCHMARK ONLY — Replicates Hidayat et al. (2024) approach of storing
     *         each raw IoT reading string directly in blockchain contract storage.
     */
    function storeRawString(
        string calldata payload
    ) external onlyRole(ROLE_RESIDENT) {
        require(bytes(payload).length > 0, "Baseline: Empty payload");
        _rawPayloads.push(payload);

        emit RawStringStored(
            _rawPayloads.length - 1,
            payload,
            msg.sender,
            block.timestamp
        );
    }

    /**
     * @notice Returns total number of baseline raw strings stored.
     */
    function getRawPayloadCount() external view returns (uint256) {
        return _rawPayloads.length;
    }

    /**
     * @notice Retrieves a baseline raw string record by index.
     */
    function getRawPayload(uint256 index) external view returns (string memory) {
        require(index < _rawPayloads.length, "Baseline: Index out of bounds");
        return _rawPayloads[index];
    }
}
