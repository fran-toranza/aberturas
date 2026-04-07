const app = require("./app");
const { initializeDatabase } = require("./config/database");

const PORT = Number(process.env.PORT || 3001);

initializeDatabase();

app.listen(PORT, () => {
  console.log(`API escuchando en http://localhost:${PORT}`);
});
