import multer from "multer";
import { fileDirBukti } from "../utils/tools.cjs";

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, fileDirBukti());
  },
  filename: function (req, file, cb) {
    // validatin mime type in here
    const uniqueSuffix = Date.now().toString();
    cb(null, `${uniqueSuffix}${file.originalname}`);

    //   false
  },
});

export default multer({ storage: storage }).single("bukti");
