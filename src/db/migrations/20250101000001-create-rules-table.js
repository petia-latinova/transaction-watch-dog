
export async function up(queryInterface, Sequelize) {
    await queryInterface.createTable('rules', {
        id: {
            type: Sequelize.STRING(36),
            primaryKey: true,
            allowNull: false
        },
        name: {
            type: Sequelize.STRING(255),
            allowNull: false
        },
        description: {
            type: Sequelize.TEXT,
            allowNull: true
        },
        config: {
            type: Sequelize.JSON,
            allowNull: false
        },
        is_active: {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: true
        },
        priority: {
            type: Sequelize.TINYINT,
            allowNull: false,
            defaultValue: 50
        },
        created_by: {
            type: Sequelize.STRING(255),
            allowNull: true
        },
        trigger_count: {
            type: Sequelize.INTEGER,
            defaultValue: 0
        },
        version: {
            type: Sequelize.INTEGER,
            defaultValue: 1
        },
        last_triggered_at: {
            type: Sequelize.DATE,
            allowNull: true
        },
        created_at: {
            allowNull: false,
            type: Sequelize.DATE
        },
        updated_at: {
            allowNull: false,
            type: Sequelize.DATE
        }
    });
}

export async function down(queryInterface, Sequelize) {
    await queryInterface.dropTable('rules');
}
