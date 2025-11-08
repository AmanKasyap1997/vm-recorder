const express = require("express");
const axios = require("axios");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const FormData = require("form-data");

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({ dest: "uploads/" });

app.get("/", (req, res) => {
  res.send("✅ Vimeo Recorder API is running!");
});

app.post("/upload", upload.single("video"), async (req, res) => {
  try {
    const { contactId, conversationId } = req.body;
    const filePath = req.file.path;

    const form = new FormData();
    form.append("file_data", fs.createReadStream(filePath));

    const vimeoRes = await axios.post(
      `https://api.vimeo.com/me/videos`,
      form,
      {
        headers: {
          Authorization: `Bearer ${process.env.VIMEO_TOKEN}`,
          ...form.getHeaders(),
        },
      }
    );

    const vimeoLink = vimeoRes.data?.link;
    fs.unlinkSync(filePath);

    if (contactId && conversationId && process.env.GHL_API_KEY) {
      await axios.post(
        `https://services.leadconnectorhq.com/conversations/messages/`,
        {
          contactId,
          conversationId,
          message: `🎥 Video uploaded: ${vimeoLink}`,
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.GHL_API_KEY}`,
            Version: "2021-07-28",
            "Content-Type": "application/json",
          },
        }
      );
    }

    res.json({ success: true, vimeoLink });
  } catch (err) {
    console.error("❌ Upload failed:", err.response?.data || err.message);
    res.status(500).json({ error: "Upload failed", details: err.message });
  }
});

module.exports = app;
