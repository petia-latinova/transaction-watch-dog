import { DataTypes } from 'sequelize';
import { v4 as uuidv4 } from 'uuid';

export const RuleModel = (sequelize) => {
  const Rule = sequelize.define('Rule', {
    id: {
      type: DataTypes.STRING(36),
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [3, 255]
      }
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    config: {
      type: DataTypes.JSON,
      allowNull: false,
      validate: {
        isValidConfig(value) {
          // Custom validation for rule config
          if (!value.criteria && !value.groups && !value.conditions) {
            throw new Error('Rule config must contain criteria, groups, or conditions');
          }
        }
      }
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: 'is_active'
    },
    priority: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 50,
      validate: {
        min: 1,
        max: 100
      }
    },
    createdBy: {
      type: DataTypes.STRING(255),
      allowNull: true,
      field: 'created_by'
    },
    createdAt: {
      type: DataTypes.DATE,
      field: 'created_at'
    },
    updatedAt: {
      type: DataTypes.DATE,
      field: 'updated_at'
    },
    lastTriggeredAt: {
      type: DataTypes.DATE,
      field: 'last_triggered_at'
    },
    triggerCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'trigger_count'
    },
    version: {
      type: DataTypes.INTEGER,
      defaultValue: 1
    }
  }, {
    tableName: 'rules',
    timestamps: true,
    underscored: true,
    hooks: {
      beforeCreate: (rule) => {
        if (!rule.id) {
          rule.id = uuidv4();
        }
      },
      afterUpdate: (rule) => {
        // Auto-increment version on update
        rule.version += 1;
      }
    }
  });

  Rule.associate = (models) => {
    Rule.hasMany(models.Transaction, {
      foreignKey: 'rule_id',
      as: 'matches'
    });
  };

  return Rule;
};
