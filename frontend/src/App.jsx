import { Routes, Route } from "react-router-dom";
import { ToastContainer } from "react-toastify";

import Navbar from "./component/Navbar";


import Home from "./pages/Home";
import Optimizer from "./pages/Optimizer";
import Results from "./pages/Results";
import Report from "./pages/Report";
import LeadCapture from "./pages/LeadCapture";
import NotFound from "./pages/NotFound";

function App() {
    return (
        <>

            <main>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/optimizer" element={<Optimizer />} />
                    <Route path="/results" element={<Results />} />
                    <Route path="/report/:publicId" element={<Report />} />
                    <Route path="/lead-capture" element={<LeadCapture />} />
                    <Route path="*" element={<NotFound />} />
                </Routes>
            </main>

   

            <ToastContainer
                position="top-right"
                autoClose={3000}
                newestOnTop
                closeOnClick
                pauseOnHover
                theme="colored"
            />
        </>
    );
}

export default App;