const cors = require("cors");
const express = require("express");
const router = require("./routes");

const app = express();

app.use(
  cors({
    origin: "*",
  }),
);
app.use(express.json());
app.use("/api", router);

app.use((error, _request, response, _next) => {
  const statusCode = error.statusCode || 500;

  response.status(statusCode).json({
    error: error.message || "Ocurrio un error inesperado.",
  });
});

module.exports = app;
