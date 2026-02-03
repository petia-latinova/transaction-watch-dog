import { DataTypes } from 'sequelize';
import { v4 as uuidv4 } from 'uuid';

export const TransactionModel = (sequelize) => {
  const Transaction = sequelize.define('Transaction', {
    id: {
      type: DataTypes.STRING(36),
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    ruleId: {
      type: DataTypes.STRING(36),
      allowNull: false,
      field: 'rule_id'
    },
    transactionHash: {
      type: DataTypes.STRING(66),
      allowNull: false,
      validate: {
        is: /^0x[0-9a-fA-F]{64}$/
      },
      field: 'transaction_hash'
    },
    blockNumber: {
      type: DataTypes.BIGINT,
      allowNull: false,
      field: 'block_number'
    },
    blockHash: {
      type: DataTypes.STRING(66),
      allowNull: false,
      field: 'block_hash'
    },
    transactionIndex: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'transaction_index'
    },
    fromAddress: {
      type: DataTypes.STRING(42),
      allowNull: false,
      validate: {
        is: /^0x[0-9a-fA-F]{40}$/
      },
      field: 'from_address'
    },
    toAddress: {
      type: DataTypes.STRING(42),
      allowNull: true,
      validate: {
        is: /^0x[0-9a-fA-F]{40}$/
      },
      field: 'to_address'
    },
    value: {
      type: DataTypes.STRING(78),
      allowNull: true,
      validate: {
        isValidBigInt(value) {
          if (value && !/^[0-9]+$/.test(value)) {
            throw new Error('Value must be a numeric string');
          }
        }
      }
    },
    gasPrice: {
      type: DataTypes.STRING(78),
      allowNull: true,
      field: 'gas_price'
    },
    gasUsed: {
      type: DataTypes.BIGINT,
      allowNull: true,
      field: 'gas_used'
    },
    inputData: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'input_data'
    },
    nonce: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    status: {
      type: DataTypes.TINYINT,
      allowNull: true
    },
    timestamp: {
      type: DataTypes.DATE,
      allowNull: false
    },
    transactionData: {
      type: DataTypes.JSON,
      allowNull: false,
      field: 'transaction_data'
    },
    matchedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: 'matched_at'
    },
    requiredConfirmations: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'required_confirmations'
    },
    matchStatus: {
      type: DataTypes.ENUM('pending', 'confirmed', 'reorged', 'invalidated'),
      defaultValue: 'pending',
      field: 'match_status'
    }
  }, {
    tableName: 'transactions',
    timestamps: false,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['transaction_hash', 'rule_id']
      }
    ],
    hooks: {
      beforeCreate: (transaction) => {
        if (!transaction.id) {
          transaction.id = uuidv4();
        }
        // Ensure addresses are lowercase
        if (transaction.fromAddress) {
          transaction.fromAddress = transaction.fromAddress.toLowerCase();
        }
        if (transaction.toAddress) {
          transaction.toAddress = transaction.toAddress.toLowerCase();
        }
      }
    }
  });

  Transaction.associate = (models) => {
    Transaction.belongsTo(models.Rule, {
      foreignKey: 'rule_id',
      as: 'rule'
    });

  };

  return Transaction;
};
