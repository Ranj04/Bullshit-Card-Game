import "dotenv/config";

import { createApp } from "./app";
import logger from "./lib/logger";

const PORT = process.env.PORT || 3000;
const { httpServer } = createApp();

httpServer.listen(PORT, () => {
  logger.info(`Server started on port ${PORT}`);
});
