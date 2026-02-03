import { RuleModel } from './Rule.js';
import { TransactionModel } from './Transaction.js';

export function initModels(sequelize) {
  const Rule = RuleModel(sequelize);
  const Transaction = TransactionModel(sequelize);

  Rule.associate?.({ Transaction });
  Transaction.associate?.({ Rule });

  return { Rule, Transaction };
}
