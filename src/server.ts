
import dotenv from "dotenv";
import app from "./app";

dotenv.config();

const PORT = process.env.PORT || 5000;

// Start the backend server
app.listen(PORT, () => {
    console.log(`AstroConnect server running on port ${PORT}`);
});
