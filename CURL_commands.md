# Example FilterEngine API Rules

This file provides **example `curl` requests** to interact with the FilterEngine API for Ethereum transaction monitoring.  
These examples cover realistic blockchain monitoring scenarios.

---

## 1. Create a Simple ETH Transfer Rule

```bash
curl -X POST http://localhost:3000/api/rules   -H "Content-Type: application/json"   -d '{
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
  }'
```

## 2. High-Value ETH Transfer Alert

```bash
curl -X POST http://localhost:3000/api/rules \
  -H "Content-Type: application/json" \
  -d '{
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
  }'
```

## 3. USDT Transfer to Specific Address

```bash
curl -X POST http://localhost:3000/api/rules \
  -H "Content-Type: application/json" \
  -d '{
    "name": "USDT Transfer to Treasury",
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
  }'
```

## 4. Contract Interaction with High Gas

```bash
curl -X POST http://localhost:3000/api/rules \
  -H "Content-Type: application/json" \
  -d '{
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
  }'
```

## 5. Multi-sig Wallet Activity

```bash
curl -X POST http://localhost:3000/api/rules \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Gnosis Safe Execution",
    "description": "Monitor multi-sig wallet executions",
    "priority": 85,
    "isActive": true,
    "config": {
      "conditions": [
        {
          "field": "transaction.to",
          "operator": "addressIn",
          "value": [
            "0x34CfAC646f301356fAa8B21e94227e3583Fe3F5F",
            "0x76E2cFc1F5Fa8F6a5b3fC4C8F4788F0116861F9B",
            "0x9D1dC3cFdAdF3318DD63c1a9FbDb4Ad6cD4b8170"
          ]
        },
        {
          "operator": "hasEvent",
          "value": {
            "signature": "0x442e715f626346e8c54381002da614f62bee8d27386535b2521ec8540898556e"
          }
        }
      ]
    }
  }'
```

## 6. Flash Loan Detection

```bash
curl -X POST http://localhost:3000/api/rules \
  -H "Content-Type: application/json" \
  -d '{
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
  }'
```

## 7. Suspicious Activity (OR conditions)

```bash
curl -X POST http://localhost:3000/api/rules \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Suspicious Activity Monitor",
    "description": "Alert on multiple suspicious patterns",
    "priority": 100,
    "isActive": true,
    "config": {
      "groups": [
        {
          "type": "OR",
          "conditions": [
            {
              "field": "transaction.from",
              "operator": "addressIn",
              "value": [
                "0x8576acc5c05d6ce88f4e49bf65bdf0c62f91353c",
                "0x1da5821544e25c636c1417ba96ade4cf6d2f9b5a"
              ]
            },
            {
              "field": "transaction.value",
              "operator": "numBetween",
              "value": {
                "min": "999999999999999999",
                "max": "1000000000000000001"
              }
            },
            {
              "field": "receipt.gasUsed",
              "operator": "numGt",
              "value": "1000000"
            }
          ]
        }
      ]
    }
  }'
```

## 8. Time-based Rule (Maintenance Mode)

```bash
curl -X POST http://localhost:3000/api/rules \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Weekend Monitoring",
    "description": "Stricter monitoring during weekends",
    "priority": 60,
    "isActive": true,
    "activeFrom": "2024-01-06T00:00:00Z",
    "activeUntil": "2024-01-08T00:00:00Z",
    "config": {
      "conditions": [
        {
          "field": "transaction.value",
          "operator": "numGt",
          "value": "1000000000000000000"
        },
        {
          "field": "block.timestamp",
          "operator": "numGt",
          "value": "1704499200"
        }
      ]
    }
  }'
```

## 9. NFT Marketplace Activity

```bash
curl -X POST http://localhost:3000/api/rules \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Large NFT Sale on OpenSea",
    "description": "Monitor high-value NFT transactions",
    "priority": 75,
    "isActive": true,
    "config": {
      "conditions": [
        {
          "field": "transaction.to",
          "operator": "addressEq",
          "value": "0x7Be8076f4EA4A4AD08075C2508e481d6C946D12b"
        },
        {
          "field": "transaction.value",
          "operator": "numGt",
          "value": "100000000000000000000"
        },
        {
          "operator": "hasEvent",
          "value": {
            "signature": "0xc4109843e0b7d514e4c093114b863f8e7d8d9a458c372cd51bfe526b588006c9"
          }
        }
      ]
    }
  }'
```

## 10. Bridge Withdrawal Monitoring

```bash
curl -X POST http://localhost:3000/api/rules \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Large Bridge Withdrawal",
    "description": "Monitor large withdrawals from bridges",
    "priority": 85,
    "isActive": true,
    "config": {
      "conditions": [
        {
          "field": "transaction.to",
          "operator": "addressIn",
          "value": [
            "0x4Dbd4fc535Ac27206064B68FfCf827b0A60BAB3f",
            "0x5aC39Ed42e14Cf330A864d7D1B82690B4D1B9E61"
          ]
        },
        {
          "field": "transaction.value",
          "operator": "numGt",
          "value": "500000000000000000000"
        }
      ]
    }
  }'
```

## 11. Complex Multi-condition Rule

```bash
curl -X POST http://localhost:3000/api/rules \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Smart Contract Deployment + Funding",
    "description": "Alert when new contract is deployed and immediately funded",
    "priority": 95,
    "isActive": true,
    "config": {
      "groups": [
        {
          "type": "AND",
          "conditions": [
            {
              "field": "isContractCreation",
              "operator": "boolEq",
              "value": true
            },
            {
              "field": "transaction.value",
              "operator": "numGt",
              "value": "10000000000000000000"
            }
          ]
        },
        {
          "type": "AND",
          "conditions": [
            {
              "field": "receipt.contractAddress",
              "operator": "addressNotIn",
              "value": []
            },
            {
              "field": "receipt.gasUsed",
              "operator": "numBetween",
              "value": {
                "min": "100000",
                "max": "5000000"
              }
            }
          ]
        }
      ]
    }
  }'
```

## 12. Transfer from address with minimal amount

```bash
curl -X POST http://localhost:3000/api/rules   -H "Content-Type: application/json"   -d '{
    "name": "Transfer from address with min amount",
    "description": "Monitor transfers from an address",
    "priority": 80,
    "isActive": true,
    "config": {
      "conditions": [
        {
          "field": "transaction.from",
          "operator": "addressEq",
          "value": "0xdadB0d80178819F2319190D340ce9A924f783711"
        },
        {
          "field": "transaction.value",
          "operator": "numGt",
          "value": "10000000000000000"
        }
      ]
    }
  }'
```

These examples cover various real-world scenarios:

High-value transfers - Security monitoring

Token transfers - Treasury management

Gas monitoring - Cost optimization

Multi-sig wallets - Governance monitoring

Flash loans - DeFi security

Suspicious patterns - Fraud detection

Time-based rules - Scheduled monitoring

NFT activity - Marketplace monitoring

Bridge activity - Cross-chain security

Complex patterns - Advanced threat detection

Each uses different operators and field combinations to demonstrate the flexibility of your FilterEngine.
