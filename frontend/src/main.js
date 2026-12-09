import { App } from "./components/App.js";
import { WSClient } from "./components/WSClient.js";
import "./styles/main.css";

const ws = new WSClient();
const app = new App(document.getElementById("app"), ws);
app.start();
