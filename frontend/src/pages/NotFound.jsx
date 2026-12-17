import { Link } from "react-router-dom";

function NotFound() {
    return (
        <div className="container min-vh-100 d-flex justify-content-center align-items-center">
            <div className="text-center">
                <h1 className="display-1 fw-bold text-primary">404</h1>

                <h2 className="fw-bold">Page Not Found</h2>

                <p className="text-secondary">
                    Sorry, the page you are looking for does not exist
                    or may have been moved.
                </p>

                <Link to="/" className="btn btn-primary px-4">
                    Back to Home
                </Link>
            </div>
        </div>
    );
}

export default NotFound;