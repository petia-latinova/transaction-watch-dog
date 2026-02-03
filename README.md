## FilterEngine - Ethereum Transaction Monitoring Engine
### Overview

FilterEngine is a specialized rule engine for monitoring Ethereum blockchain transactions. It provides domain-specific operators optimized for blockchain data patterns.

## Available Operators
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

## Numeric Operators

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

## Method/Input Operators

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

## Event/Log Operators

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

## Blockchain-Specific Operators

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

## Logical Operators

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

## Field Reference

### Transaction Fields

    transaction.hash

    transaction.from

    transaction.to

    transaction.value

    transaction.input

    transaction.gasPrice

    transaction.gasLimit

    transaction.nonce

    transaction.methodSignature

### Block Fields

    block.number

    block.timestamp

    block.hash

    block.miner

### Receipt Fields

    receipt.status

    receipt.gasUsed

    receipt.logsCount

    receipt.contractAddress

### Log Fields

    log.count

    log.topics[n]

    log.address[n]

    log.data[n]

### Derived Fields

    isContractCreation

    isContractCall

    isETHTransfer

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

## Performance Tips

    Use exact matches (addressEq, methodIs) instead of inputContains when possible

    Order conditions by selectivity (most restrictive first)

    Use stopOnMatch: true for rules that don't need multiple matches

    Cache contract code checks when using isContract operator

    Batch evaluations when checking multiple transactions

## Error Handling

The FilterEngine includes comprehensive error handling:

    Invalid operators return false and log warnings

    Invalid field paths return null

    BigInt conversion errors return null

    All async operations have try-catch blocks
