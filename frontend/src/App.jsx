
import { useEffect, useState } from "react";
import api from "./services/api";
import "bootstrap/dist/css/bootstrap.min.css";

function App() {
    const [dbStatus, setDbStatus] = useState("Checking database...");

    useEffect(() => {
        api.get("/db-health")
            .then((response) => {
                setDbStatus(response.data.message);
            })
            .catch((error) => {
                console.error("Database API error:", error);
                setDbStatus("Database connection failed!");
            });
    }, []);

    return (
        <div className="container mt-5">
            <h1 className="text-primary">
                LLM Cost Optimizer
            </h1>

            <div className="alert alert-success mt-4">
                {dbStatus}
            </div>
        </div>
    );
}

export default App;
