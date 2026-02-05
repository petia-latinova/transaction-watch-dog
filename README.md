# Ethereum Transaction Ruling System

A backend project built with **JavaScript**, **Node.js**, and **Express**, database integration, Docker support, and automated tooling for quality and testing.

The project is implementation of Ruling system that will monitor and watch all Ethereum transaction that will store and filter data based on predefined dynamic configuration.

---

## Table of Contents

1. [Features](#1-features)
2. [Tech Stack](#2-tech-stack)
3. [Setup & Installation](#3-setup--installation)
4. [Environment Variables](#4-environment-variables)
5. [Available Commands](#5-available-commands)
6. [Testing](#6-testing)
7. [System Architecture and design choices](#7-system-architecture-and-design-choices)
8. [Database Schema Overview](#8-database-schema-overview)
9. [FilterEngine - Ethereum Transaction Monitoring Engine](#9-filterengine---ethereum-transaction-monitoring-engine)
10. [Logging](#10-logging)
11. [Swagger documentation](#11-swagger-documentation)

---

## 1. Features

- RESTful API with Express
- MySQL database integration via Sequlize
- Logging using Winston
- API documentation with Swagger
- Automated code formatting and linting
- Unit testing with Jest
- Containerized development and production with Docker
- Blockchain Analyzes with Ethers and Infura

---

## 2. Tech Stack

| Tool / Library        | Purpose                                                    |
| --------------------- | ---------------------------------------------------------- |
| **JavaScript**        | Dynamic language powering backend logic                    |
| **Node.js & Express** | Backend framework                                          |
| **MySQL**             | Database                                                   |
| **Sequelize**         | ORM for database entities, migrations, and queries         |
| **Docker**            | Consistent containerized environment                       |
| **Jest**              | Unit testing framework                                     |
| **ESLint + Prettier** | Code quality and formatting                                |
| **Husky**             | Git hooks to run scripts for code formating before commits |
| **Swagger**           | API documentation                                          |
| **Winston**           | Logging                                                    |
| **Ethers**            | Blockchain Provider                                        |

---

## 3. Setup & Installation

### 1. Clone the repository

```bash
git clone https://github.com/petia-latinova/transaction-watch-dog.git
cd transaction-watch-dog
```

### 2. Install dependencies

```bash
npm install
```

### 3. Start Production

```bash
npm run start
```

for Development:

### 3. Start DB

```bash
npm run start-db
```

### 4. Run DB migration

```bash
npm run db:init
```

### 5. Start Development

```bash
npm run dev
```

_Note: The project can be tested with curl commands added in this file [View example CURL commands](./CURL_commands.md) and with Swagger [Swagger documentation](#11-swagger-documentation)_

## 4. Environment variables

Create/Edit a `.env` file at the root. Check `.env.example`

_Note: It's not a good practise to commit .env or .env.development files but for easier interview task-demo setup the files are uploaded in github_

## 5. Available Commands

| **Command**           | **Description**                                   |
| --------------------- | ------------------------------------------------- |
| npm start             | Start all Docker containers (production mode)     |
| npm run dev           | Start the server in development mode with nodemon |
| npm run start-db      | Start only the database using Docker              |
| npm run db:init       | Initialize the database                           |
| npm run stop-db       | Stop the database Docker container                |
| npm test              | Run unit tests using Jest                         |
| npm run test:coverage | Run tests and generate coverage report            |
| npm run lint          | Run ESLint to check code quality                  |
| npm run format        | Format code using Prettier                        |
| npm run format:check  | Check code formatting without changing files      |
| npm run prepare:dev   | Setup Husky git hooks for pre-commit tasks        |

## 6. Testing

Run unit tests:

```bash
npm test
```

Check coverage:

```bash
npm run test:coverage
```

## 7. System Architecture and design choices

#### Design Decisions – Rule Engine Motivation

The chosen approach represents a balance between flexibility and ease of use.

It provides users with a rich set of predefined, easy-to-use operators, while also allowing advanced users to define complex rules that require deeper knowledge of Ethereum transaction and block structures.

#### Why this approach?

Initially, I considered implementing a simple filtering system where users could specify fields such as `to` and `from` addresses, minimum and maximum values, and similar constraints. However, this approach would not cover many real-world scenarios involving smart contracts, internal calls, and emitted events.

The task specification did not explicitly define the required depth of rule expressiveness, so I assumed that a simple filter would be insufficient.

The next idea was to introduce fully generic rules, where users submit an array of conditions by providing:

- a field path,
- a comparison operator,
- and a value.

While this approach offers maximum flexibility, it introduces two major drawbacks:

1. It is relatively complex to use, especially for a take-home interview task that should be easy to review.
2. Operations cannot be fully generic. Depending on the invoked smart contract, the same field may represent a number, an address, or a boolean, each requiring a different comparison strategy.

I also considered dynamically fetching and decoding contract ABIs. However:

- Fetching ABIs in real time would significantly impact performance.
- Fetching and caching ABIs during rule creation would increase system complexity and push the solution beyond the intended scope of the task.

#### Final design choice

Based on these considerations, I chose a hybrid approach:

- Typed operators such as `numGt`, `boolEq`, `addressEq`
- Predefined high-level filters such as `isETHTransfer`, `isContractCreation`, and `isContractCall`
- Logical composition using `and`, `or`, and `not`
- Retaining the ability to reference arbitrary field paths for maximum flexibility

This design allows users with different levels of blockchain expertise to:

- Quickly use the system with predefined operators
- Gradually build more advanced rules as they become familiar with the rule syntax

### Production Considerations & Future Improvements

If this system were intended for real-world production use and long-term development, the following improvements would be important additions:

1. **Missed Block Backfilling on Restart**  
   Detecting and processing blocks missed during downtime is critical for a production-ready system. Without this feature, every restart would result in lost data.  
   I intentionally did not implement this because:
   - It was not explicitly required by the task
   - For an interview assignment, it would be a disadvantage, as reviewers might need to wait a long time during startup due to Infura rate limits (especially on free tiers)

2. **Additional Predefined Operators**  
   By analyzing real usage patterns, more high-level operators could be introduced, such as `isERC20Mint`, `isERC721Transfer`, and others, based on commonly used rule combinations.

3. **ABI-Aware Contract Parsing**  
   Enhancements could include:
   - Associating human-readable contract names with addresses
   - Automatically fetching or allowing users to provide contract ABIs
   - Using function names instead of method signatures
   - Automatically determining operator types (numeric, boolean, address) based on ABI definitions

4. **Redis (or Equivalent) Caching Layer**
   - Cache frequently accessed query results
   - Store delayed-confirmation transactions in Redis until they are confirmed, before persisting them to the database

5. **Query Pattern Analysis & Index Optimization**  
   Analyze the most frequently used GET queries and introduce optimized database indexes tailored to actual access patterns.

6. **Extended Analytics & Statistics Endpoints**  
   Research which statistics are most valuable to users and introduce dedicated endpoints returning aggregated metrics instead of raw transaction lists.

#### Performance Tips

- Use exact matches (addressEq, methodIs) instead of inputContains when possible

- Order conditions by selectivity (most restrictive first)

- Use stopOnMatch: true for rules that don't need multiple matches

- Cache contract code checks when using isContract operator

- Batch evaluations when checking multiple transactions

#### Error Handling

The FilterEngine includes comprehensive error handling:

- Invalid operators return false and log warnings

- Invalid field paths return null

- BigInt conversion errors return null

- All async operations have try-catch blocks

## 8. Database Schema Overview

This section describes the database models used in the project: **Rule** and **Transaction**. The schema is built with **Sequelize** and MySQL.

### Rule Model

| Column          | Type        | Nullable | Default | Description                                                             |
| --------------- | ----------- | -------- | ------- | ----------------------------------------------------------------------- |
| id              | STRING(36)  | ❌       | UUIDV4  | Primary key, auto-generated UUID                                        |
| name            | STRING(255) | ❌       | -       | Rule name, 3–255 characters                                             |
| description     | TEXT        | ✅       | -       | Optional rule description                                               |
| config          | JSON        | ❌       | -       | Rule configuration (must contain `criteria`, `groups`, or `conditions`) |
| isActive        | BOOLEAN     | ❌       | true    | Indicates if the rule is active                                         |
| priority        | TINYINT     | ❌       | 50      | Priority of the rule (1–100)                                            |
| createdBy       | STRING(255) | ✅       | -       | User who created the rule                                               |
| createdAt       | DATE        | ❌       | -       | Auto-generated timestamp                                                |
| updatedAt       | DATE        | ❌       | -       | Auto-generated timestamp                                                |
| lastTriggeredAt | DATE        | ✅       | -       | Last time the rule was triggered                                        |
| triggerCount    | INTEGER     | ❌       | 0       | Number of times the rule has been triggered                             |
| version         | INTEGER     | ❌       | 1       | Auto-incremented on update                                              |

**Relationships:**

- `Rule` **hasMany** `Transaction` as `matches` (foreign key: `rule_id`)

---

### Transaction Model

| Column                | Type       | Nullable | Default | Description                                         |
| --------------------- | ---------- | -------- | ------- | --------------------------------------------------- |
| id                    | STRING(36) | ❌       | UUIDV4  | Primary key, auto-generated UUID                    |
| ruleId                | STRING(36) | ❌       | -       | Foreign key to `Rule`                               |
| transactionHash       | STRING(66) | ❌       | -       | Ethereum transaction hash                           |
| blockNumber           | BIGINT     | ❌       | -       | Block number of the transaction                     |
| blockHash             | STRING(66) | ❌       | -       | Block hash of the transaction                       |
| transactionIndex      | INTEGER    | ❌       | -       | Index of transaction in the block                   |
| fromAddress           | STRING(42) | ❌       | -       | Sender Ethereum address (lowercased)                |
| toAddress             | STRING(42) | ✅       | -       | Recipient Ethereum address (lowercased)             |
| value                 | STRING(78) | ✅       | -       | Transaction value as numeric string                 |
| gasPrice              | STRING(78) | ✅       | -       | Gas price for transaction                           |
| gasUsed               | BIGINT     | ✅       | -       | Gas used                                            |
| inputData             | TEXT       | ✅       | -       | Input data for transaction                          |
| nonce                 | INTEGER    | ❌       | -       | Transaction nonce                                   |
| status                | TINYINT    | ✅       | -       | Status of the transaction                           |
| timestamp             | DATE       | ❌       | -       | Transaction timestamp                               |
| transactionData       | JSON       | ❌       | -       | Full transaction data as JSON                       |
| matchedAt             | DATE       | ✅       | NOW     | Timestamp when matched                              |
| requiredConfirmations | INTEGER    | ❌       | 0       | Number of confirmations required                    |
| matchStatus           | ENUM       | ❌       | pending | Status: pending / confirmed / reorged / invalidated |

**Relationships:**

- `Transaction` **belongsTo** `Rule` as `rule` (foreign key: `rule_id`)

---

**Notes:**

- All `id` fields are auto-generated using UUID v4 if not provided
- Rule `version` is incremented automatically on update
- Addresses in `Transaction` are converted to lowercase before creation
- Unique constraint on `transaction_hash + rule_id` ensures no duplicates
- Transactions table needs more indexes for commonly used filters. With one needs to be given by the stackholder or automaticy collected from the usage statistics.

## 9. FilterEngine - Ethereum Transaction Monitoring Engine

### Overview

FilterEngine is a specialized rule engine for monitoring Ethereum blockchain transactions. It provides domain-specific operators optimized for blockchain data patterns.

### Address Operators

#### addressEq

Case-insensitive address equality check.

```
{
  field: "transaction.from",
  operator: "addressEq",
  value: "0x742d35Cc6634C0532925a3b844Bc9e5C56e5cA67"
}
```

#### addressNeq

Case-insensitive address inequality check.

#### addressIn

Check if address is in a list.

```
{
  field: "transaction.to",
  operator: "addressIn",
  value: [
    "0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D",
    "0xE592427A0AEce92De3Edee1F18E0157C05861564"
  ]
}
```

#### addressNotIn

Check if address is NOT in a list.

### Numeric Operators

All numeric operators handle decimal and hex strings.

#### numEq, numNeq, numGt, numGte, numLt, numLte

Standard numeric comparisons.

```
{
  field: "transaction.value",
  operator: "numGt",
  value: "1000000000000000000"
}

{
  field: "transaction.gasPrice",
  operator: "numLte",
  value: "50000000000"
}
```

#### numBetween

Check if value is within a range.

```
{
  field: "transaction.value",
  operator: "numBetween",
  value: {
    min: "1000000000000000000",
    max: "10000000000000000000"
  }
}
```

### Method/Input Operators

#### methodIs

Check transaction method signature.

```
{
  field: "transaction.input",
  operator: "methodIs",
  value: "0xa9059cbb"
}

{
  field: "transaction.input",
  operator: "methodIs",
  value: "transfer"
}
```

Supported function names: transfer, transferFrom, approve, swapExactTokensForETH, addLiquidity

#### inputContains

Check if input data contains hex pattern.

```
{
  field: "transaction.input",
  operator: "inputContains",
  value: "a0b1c2d3"
}
```

### Event/Log Operators

#### hasEvent

Check if transaction has a specific event.

```
{
  operator: "hasEvent",
  value: {
    address: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
    signature: "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
    topics: [null, null, "0x742d35Cc6634C0532925a3b844Bc9e5C56e5cA67"]
  }
}
```

#### topicsMatch

Check if log topics match pattern.

```
{
  field: "log.topics[0]",
  operator: "topicsMatch",
  value: [
    "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
    null,
    "0x742d35Cc6634C0532925a3b844Bc9e5C56e5cA67"
  ]
}
```

### Blockchain-Specific Operators

#### isContractCreation

Check if transaction creates a contract.

```
{
  field: "transaction.to",
  operator: "isContractCreation"
}
```

#### isContract (requires provider)

Check if address is a contract.

```
{
  field: "transaction.to",
  operator: "isContract",
  value: true
}
```

### Logical Operators

#### and, or, not

Combine multiple conditions.

```
{
  operator: "and",
  value: [{
    field: "transaction.value",
    operator: "numGt",
    value: "1000000000000000000"
  },
  {
    field: "transaction.to",
    operator: "isContract",
    value: true
  }]
}
```

#### boolEq

Compare boolean values.

```
{
  field: "isETHTransfer",
  operator: "boolEq",
  value: true
}
```

### Field Reference

### Transaction Fields

`transaction.hash`, `transaction.from`, `transaction.to`, `transaction.value`, `transaction.input`, `transaction.gasPrice`, `transaction.gasLimit`, `transaction.nonce`, `transaction.methodSignature`

### Block Fields

`block.number`, `block.timestamp`, `block.hash`, `block.miner`

### Receipt Fields

`receipt.status`, `receipt.gasUsed`, `receipt.logsCount`, `receipt.contractAddress`

### Log Fields

`log.count`, `log.topics[n]`, `log.address[n]`,`log.data[n]`

### Derived Fields

`isContractCreation`, `isContractCall`, `isETHTransfer`

## Rule Configuration

### Basic Rule Structure

```
{
  id: "rule-001",
  name: "High Value ERC20 Transfer",
  isActive: true,
  priority: 1,
  activeFrom: "2024-01-01T00:00:00Z",
  activeUntil: null,
  stopOnMatch: false,
  conditions: [ ... ]
}
```

### Time-Based Activation

```
{
  isActive: true,
  activeFrom: "2024-01-01T00:00:00Z",
  activeUntil: "2024-12-31T23:59:59Z"
}
```

### Priority System

Rules are evaluated in priority order (higher priority first). Use stopOnMatch: true to stop evaluation after first match.
Real-World Examples

#### Monitor Large USDT Transfers

```
{
  id: "large-usdt-transfers",
  name: "Large USDT Transfers to Treasury",
  priority: 10,
  conditions: [
    {
      field: "transaction.to",
      operator: "addressEq",
      value: "0xdAC17F958D2ee523a2206206994597C13D831ec7"
    },
    {
      field: "transaction.input",
      operator: "methodIs",
      value: "transfer"
    },
    {
      operator: "hasEvent",
      value: {
        address: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
        signature: "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
        topics: [null, null, "0x742d35Cc6634C0532925a3b844Bc9e5C56e5cA67"]
      }
    },
    {
      field: "event.Transfer.value",
      operator: "numGte",
      value: "1000000000"
    }
  ]
}
```

#### Detect Contract Deployments with High Gas

```
{
  id: "expensive-contract-deployments",
  name: "High Gas Contract Deployments",
  priority: 5,
  conditions: [
    {
      field: "transaction.to",
      operator: "isContractCreation"
    },
    {
      field: "receipt.gasUsed",
      operator: "numGte",
      value: "3000000"
    },
    {
      field: "transaction.value",
      operator: "numGt",
      value: "0"
    }
  ]
}
```

#### Monitor Uniswap V3 Swaps

```
{
  id: "uniswap-v3-large-swaps",
  name: "Large Uniswap V3 Swaps",
  priority: 8,
  conditions: [
    {
      field: "transaction.to",
      operator: "addressEq",
      value: "0xE592427A0AEce92De3Edee1F18E0157C05861564"
    },
    {
      field: "transaction.input",
      operator: "methodIs",
      value: "exactInputSingle"
    },
    {
      field: "transaction.value",
      operator: "numGte",
      value: "5000000000000000000"
    }
  ]
}
```

#### Whitelist Monitoring

```
{
  id: "whitelist-monitor",
  name: "Monitor Whitelisted Addresses",
  priority: 20,
  conditions: [
    {
      operator: "or",
      value: [
        {
          field: "transaction.from",
          operator: "addressIn",
          value: ["0xabc...", "0xdef..."]
        },
        {
          field: "transaction.to",
          operator: "addressIn",
          value: ["0xabc...", "0xdef..."]
        }
      ]
    },
    {
      field: "transaction.value",
      operator: "numGte",
      value: "10000000000000000000"
    }
  ]
}
```

## 10. Logging

## Environment Variables / Logging Configuration

The project uses a flexible logging system with `winston` that supports **console output** and optional **file logging** with rotation. You can control logging behavior using `.env` variables.

### Logging Environment Variables

| Variable            | Description                             | Default       | Example      |
| ------------------- | --------------------------------------- | ------------- | ------------ |
| `LOG_TO_FILE`       | Enable or disable logging to file       | `false`       | `true`       |
| `LOG_DIR`           | Directory where log files are saved     | `logs`        | `logs`       |
| `FILE_LOG_LEVEL`    | Minimum log level to write to file      | `info`        | `debug`      |
| `CONSOLE_LOG_LEVEL` | Minimum log level to show on console    | `debug`       | `info`       |
| `NODE_ENV`          | Node environment (affects `debug` logs) | `development` | `production` |

---

### Log Levels

The logger supports standard **winston log levels**:

| Level   | Meaning                             | Typical Usage                                        |
| ------- | ----------------------------------- | ---------------------------------------------------- |
| `error` | Critical errors that need attention | Failed DB connection, failed transaction processing  |
| `warn`  | Warnings for unexpected behavior    | Slow API response, retryable network issues          |
| `info`  | Informational messages              | Rule loaded, transaction matched, service started    |
| `debug` | Detailed debugging information      | Full transaction data, intermediate steps (dev only) |

> Notes:
>
> - `debug` logs are only shown on the console when `NODE_ENV=development`.
> - File logging will respect the `FILE_LOG_LEVEL` setting, so you can store only `info` and above in production to reduce file size.

---

### File Logging Behavior

- Logs are rotated daily and compressed (`.gz`), with **max size 20MB per file**.
- Up to **14 days of logs** are kept by default.
- Log file names are in the format: `app-YYYY-MM-DD.log.gz`.
- The log directory is automatically created if it does not exist.

---

### Example `.env`

```env
NODE_ENV=development
LOG_TO_FILE=true
LOG_DIR=logs
FILE_LOG_LEVEL=info
CONSOLE_LOG_LEVEL=debug
```

## 11. Swagger documentation

The project have Swagger documentation for endpoint reference and testing.

Open `http://localhost:3000/api-docs`

Examples for POST /api/rules bodies:

```json
{
  "name": "Detect ETH Transfers",
  "description": "Alerts on any ETH transfer greater than 0",
  "priority": 50,
  "isActive": true,
  "config": {
    "conditions": [
      {
        "field": "isETHTransfer",
        "operator": "boolEq",
        "value": true
      }
    ]
  }
}
```

```json
{
  "name": "Large ETH Transfer Alert",
  "description": "Alert on ETH transfers above 50 ETH",
  "priority": 90,
  "isActive": true,
  "stopOnMatch": false,
  "config": {
    "conditions": [
      {
        "field": "isETHTransfer",
        "operator": "boolEq",
        "value": true
      },
      {
        "field": "transaction.value",
        "operator": "numGt",
        "value": "50000000000000000000"
      }
    ]
  }
}
```

```json
{
  "name": "USDT Transfer to Treasury - Mainnet",
  "description": "Monitor USDT transfers to company treasury address",
  "priority": 80,
  "isActive": true,
  "config": {
    "conditions": [
      {
        "field": "transaction.to",
        "operator": "addressEq",
        "value": "0x742d35Cc6634C0532925a3b844Bc9eC37c56b8e3"
      },
      {
        "field": "transaction.input",
        "operator": "methodIs",
        "value": "transfer"
      }
    ]
  }
}
```

```json
{
  "name": "High Gas Contract Call",
  "description": "Alert on contract calls with gas price > 100 Gwei",
  "priority": 70,
  "isActive": true,
  "config": {
    "groups": [
      {
        "type": "AND",
        "conditions": [
          {
            "field": "isContractCall",
            "operator": "boolEq",
            "value": true
          },
          {
            "field": "transaction.gasPrice",
            "operator": "numGt",
            "value": "100000000000"
          },
          {
            "field": "transaction.value",
            "operator": "numGt",
            "value": "0"
          }
        ]
      }
    ]
  }
}
```

```json
{
  "name": "Aave Flash Loan Detection",
  "description": "Detect flash loans on Aave protocol",
  "priority": 95,
  "isActive": true,
  "config": {
    "conditions": [
      {
        "field": "transaction.to",
        "operator": "addressEq",
        "value": "0x7d2768dE32b0b80b7a3454c06BdAc94A69DDc7A9"
      },
      {
        "field": "transaction.input",
        "operator": "methodIs",
        "value": "flashLoan"
      },
      {
        "field": "transaction.value",
        "operator": "numGt",
        "value": "1000000000000000000000"
      }
    ]
  }
}
```
