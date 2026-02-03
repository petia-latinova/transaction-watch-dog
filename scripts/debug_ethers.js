import { ethers } from 'ethers';
import 'dotenv/config';

async function main() {
    const url = process.env.INFURA_WS_URL;
    if (!url) {
        console.error('INFURA_WS_URL is missing in .env');
        process.exit(1);
    }

    console.log('Connecting to:', url);
    const provider = new ethers.WebSocketProvider(url);

    try {
        const blockNumber = await provider.getBlockNumber();
        console.log('Latest block:', blockNumber);

        console.log(`Fetching block ${blockNumber}...`);
        const block = await provider.getBlock(blockNumber, true);

        console.log('Block fetched.');
        console.log('Block type:', typeof block);
        if (block) {
            console.log('Block transactions length:', block.transactions.length);
            if (block.transactions.length > 0) {
                const firstTx = block.transactions[0];
                console.log('First transaction type:', typeof firstTx);
                console.log('First transaction value:', firstTx);

                if (typeof firstTx === 'string') {
                    console.log('Transactions are hashes. Attempting to fetch first one...');
                    try {
                        const fullTx = await provider.getTransaction(firstTx);
                        console.log('Fetched full tx:', fullTx ? 'Success' : 'Null');
                        if (fullTx) {
                            console.log('Tx structure keys:', Object.keys(fullTx));
                        }
                    } catch (e) {
                        console.error('Error fetching tx:', e);
                    }
                } else {
                    console.log('Transactions are objects.');
                    console.log('Tx structure keys:', Object.keys(firstTx));
                }
            } else {
                console.log('Block has no transactions. Trying previous block...');
                const prevBlock = await provider.getBlock(blockNumber - 1, true);
                if (prevBlock && prevBlock.transactions.length > 0) {
                    console.log('Previous block has txs. Type:', typeof prevBlock.transactions[0]);
                }
            }
        } else {
            console.log('Block is null');
        }

    } catch (error) {
        console.error('Error in script:', error);
    } finally {
        // Keep alive briefly then exit or just exit? WebSocket keeps alive.
        // Explicitly destroy to exit script
        if (provider.websocket) {
            provider.destroy();
        }
    }
}

main();
