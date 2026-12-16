const pool = require("./db"); 
const express = require("express");
const authRoutes = require("./routes/auth");
const verifyToken = require("./middleware/authmiddleware");
const allowRoles = require("./middleware/rolemiddleware");
const app = express();
app.use(express.json());
app.use("/api/auth", authRoutes);
app.get("/health", (req, res) => {
  res.json({ status: "OK", message: "AstroConnect backend running" });
});
app.get("/db-test", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json({
      status: "success",
      time: result.rows[0].now
    });
  } catch (error) {
    console.error("DATABASE ERROR:", error.message);
    res.status(500).json({
      status: "error",
      message: "Database connection failed"
    });
  }
});
app.get("/api/profile", verifyToken, (req, res) => {
  res.json({
    message: "Protected API accessed successfully",
    user: req.user
  });
});
app.get("/api/user", verifyToken, allowRoles("USER"), (req, res) => {
  res.json({ message: "USER access granted" });
});

app.get("/api/astrologer", verifyToken, allowRoles("ASTROLOGER"), (req, res) => {
  res.json({ message: "ASTROLOGER access granted" });
});

app.get("/api/admin", verifyToken, allowRoles("ADMIN"), (req, res) => {
  res.json({ message: "ADMIN access granted" });
});
app.listen(5000, () => {
  console.log("Server running on port 5000");
});