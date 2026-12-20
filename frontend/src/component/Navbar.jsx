import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import "../styles/Navbar.css";

const NAV_ITEMS = [{ to: "/", label: "Home", end: true }];

function Navbar() {
    const [isOpen, setIsOpen] = useState(false);
    const [isScrolled, setIsScrolled] = useState(false);
    const togglerRef = useRef(null);

    const closeMenu = useCallback(() => setIsOpen(false), []);
    const toggleMenu = useCallback(() => setIsOpen((prev) => !prev), []);

    // Elevate navbar smoothly after scrolling past the top
    useEffect(() => {
        let ticking = false;

        const updateScrollState = () => {
            setIsScrolled(window.scrollY > 12);
            ticking = false;
        };

        const handleScroll = () => {
            if (!ticking) {
                ticking = true;
                window.requestAnimationFrame(updateScrollState);
            }
        };

        updateScrollState();
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    // Close mobile menu on browser back/forward navigation
    useEffect(() => {
        window.addEventListener("popstate", closeMenu);
        return () => window.removeEventListener("popstate", closeMenu);
    }, [closeMenu]);

    // Close mobile menu when resizing to desktop breakpoint
    useEffect(() => {
        const mql = window.matchMedia("(min-width: 992px)");
        const handleChange = (event) => {
            if (event.matches) closeMenu();
        };

        mql.addEventListener("change", handleChange);
        return () => mql.removeEventListener("change", handleChange);
    }, [closeMenu]);

    // Escape key handling + background scroll lock while mobile menu is open
    useEffect(() => {
        if (!isOpen) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                setIsOpen(false);
                togglerRef.current?.focus();
            }
        };

        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen]);

    return (
        <>
            <header
                className={`app-navbar${isScrolled ? " is-scrolled" : ""}${
                    isOpen ? " menu-open" : ""
                }`}
            >
                <nav
                    className="app-navbar-inner"
                    aria-label="Primary navigation"
                >
                    <Link
                        className="app-navbar-brand"
                        to="/"
                        onClick={closeMenu}
                    >
                        <span className="app-navbar-logo" aria-hidden="true">
                            <svg
                                width="18"
                                height="18"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.4"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z" />
                            </svg>
                        </span>
                        <span className="app-navbar-brand-text">
                            LLM Cost Optimizer
                        </span>
                    </Link>

                    <button
                        ref={togglerRef}
                        className={`app-navbar-toggler${isOpen ? " is-open" : ""}`}
                        type="button"
                        onClick={toggleMenu}
                        aria-controls="mainNavbar"
                        aria-expanded={isOpen}
                        aria-label={
                            isOpen ? "Close navigation menu" : "Open navigation menu"
                        }
                    >
                        <span className="app-toggler-box" aria-hidden="true">
                            <span className="app-toggler-line" />
                            <span className="app-toggler-line" />
                            <span className="app-toggler-line" />
                        </span>
                    </button>

                    <div
                        className={`app-navbar-menu${isOpen ? " is-open" : ""}`}
                        id="mainNavbar"
                    >
                        <ul className="app-navbar-links">
                            {NAV_ITEMS.map((item, index) => (
                                <li
                                    className="app-navbar-item"
                                    key={item.to}
                                    style={{ "--item-index": index }}
                                >
                                    <NavLink
                                        to={item.to}
                                        end={item.end}
                                        onClick={closeMenu}
                                        className={({ isActive }) =>
                                            `app-nav-link${
                                                isActive ? " is-active" : ""
                                            }`
                                        }
                                    >
                                        {item.label}
                                    </NavLink>
                                </li>
                            ))}

                            <li
                                className="app-navbar-cta-item"
                                style={{ "--item-index": NAV_ITEMS.length }}
                            >
                                <Link
                                    className="app-navbar-cta"
                                    to="/optimizer"
                                    onClick={closeMenu}
                                >
                                    Start Optimizing
                                    <span
                                        className="app-navbar-cta-arrow"
                                        aria-hidden="true"
                                    >
                                        →
                                    </span>
                                </Link>
                            </li>
                        </ul>
                    </div>
                </nav>

                <div className="app-navbar-progress" aria-hidden="true" />
            </header>

            <div
                className={`app-navbar-backdrop${isOpen ? " is-open" : ""}`}
                onClick={closeMenu}
                aria-hidden="true"
            />
        </>
    );
}

export default Navbar;