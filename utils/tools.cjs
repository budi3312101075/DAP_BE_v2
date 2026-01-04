const dayjs = require("dayjs");
const { randomUUID } = require("crypto");
const path = require("path");

const dateValue = () => {
  return dayjs().format("YYYY-MM-DD-HH:mm:ss");
};

const fileDirBukti = () => path.join(__dirname, "../public/bukti-pengajuan/");

const fileDirTransfer = () => path.join(__dirname, "../public/bukti-transfer/");

const uuid = () => randomUUID();

module.exports = { dateValue, fileDirBukti, fileDirTransfer, uuid };
