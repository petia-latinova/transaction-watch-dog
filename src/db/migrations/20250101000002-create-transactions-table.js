
export async function up(queryInterface, Sequelize) {
    await queryInterface.createTable('transactions', {
        id: {
            type: Sequelize.STRING(36),
            primaryKey: true,
            allowNull: false
        },
        rule_id: {
            type: Sequelize.STRING(36),
            allowNull: false,
            references: {
                model: 'rules',
                key: 'id'
            },
            onUpdate: 'CASCADE',
            onDelete: 'CASCADE'
        },
        transaction_hash: {
            type: Sequelize.STRING(66),
            allowNull: false
        },
        block_number: {
            type: Sequelize.BIGINT,
            allowNull: false
        },
        block_hash: {
            type: Sequelize.STRING(66),
            allowNull: false
        },
        transaction_index: {
            type: Sequelize.INTEGER,
            allowNull: false
        },
        from_address: {
            type: Sequelize.STRING(42),
            allowNull: false
        },
        to_address: {
            type: Sequelize.STRING(42),
            allowNull: true
        },
        value: {
            type: Sequelize.STRING(78),
            allowNull: true
        },
        gas_price: {
            type: Sequelize.STRING(78),
            allowNull: true
        },
        gas_used: {
            type: Sequelize.BIGINT,
            allowNull: true
        },
        input_data: {
            type: Sequelize.TEXT,
            allowNull: true
        },
        nonce: {
            type: Sequelize.INTEGER,
            allowNull: false
        },
        status: {
            type: Sequelize.TINYINT,
            allowNull: true
        },
        timestamp: {
            type: Sequelize.DATE,
            allowNull: false
        },
        transaction_data: {
            type: Sequelize.JSON,
            allowNull: false
        },
        matched_at: {
            type: Sequelize.DATE,
            defaultValue: Sequelize.NOW
        },
        required_confirmations: {
            type: Sequelize.INTEGER,
            defaultValue: 0
        },
        match_status: {
            type: Sequelize.ENUM('pending', 'confirmed', 'reorged', 'invalidated'),
            defaultValue: 'pending'
        }
    });

    await queryInterface.addIndex('transactions', ['transaction_hash', 'rule_id'], {
        unique: true,
        name: 'unique_tx_rule'
    });
}

export async function down(queryInterface, Sequelize) {
    await queryInterface.dropTable('transactions');
}
