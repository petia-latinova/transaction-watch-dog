import { ethers } from 'ethers';

export const provider = new ethers.WebSocketProvider(
  process.env.INFURA_WS_URL
);
