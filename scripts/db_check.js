import { sequelize, models } from '../src/config/database.js';

async function check() {
    try {
        await sequelize.authenticate();
        console.log('DB Connected.');

        const rules = await models.Rule.findAll();
        console.log(`Rules found: ${rules.length}`);
        rules.forEach(r => {
            console.log(`- Rule: ${r.name} (ID: ${r.id}), Active: ${r.isActive}`);
            console.log(`  Config: ${JSON.stringify(r.config)}`);
        });

        const txs = await models.Transaction.findAll({ limit: 5, order: [['createdAt', 'DESC']] });
        console.log(`Transactions found (last 5): ${txs.length}`);
        txs.forEach(t => {
            console.log(`- Tx: ${t.transactionHash}, Rule: ${t.ruleId}, MatchStatus: ${t.matchStatus}`);
        });

    } catch (error) {
        console.error('DB Check Error:', error);
    } finally {
        await sequelize.close();
    }
}

check();
