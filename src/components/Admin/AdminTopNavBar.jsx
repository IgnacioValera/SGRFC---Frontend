import React from 'react'
import { useNavigate, NavLink } from 'react-router-dom';
import { BsDoorOpen } from 'react-icons/bs';
import logo from '../../assets/logo_blanco.png';
import { useAuth } from '../../context/AuthContext';
import { Modal, Box, Divider } from '@mui/material';
import { MdAdminPanelSettings } from "react-icons/md";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUserGear } from '@fortawesome/free-solid-svg-icons';


export default function AdminTopNavBar() {
    const navigate = useNavigate();
    const { logout } = useAuth();
    const [openLO, setIsOpenLO] = React.useState(false);
    const [isNavCollapsed, setIsNavCollapsed] = React.useState(true);

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    const links = [
        { path: '/employee-admin', label: 'Plantilla' },
        { path: '/data-capture-admin', label: 'Captura' },
        { path: '/admin-summary', label: 'Resumen' },
        { path: '/admin-definitions', label: 'Definiciones' },
        { path: '/admin-instances', label: 'Instancia' },
        { path: '/admin-users', label: 'Usuarios' },
    ];

    const navLinkStyle = ({ isActive }) => ({
        padding: '8px 12px',
        fontSize: '18px',
        fontFamily: '"Nunito", "Quicksand", "Lato", "Verdana", sans-serif',
        color: isActive ? '#a57f2c' : '#ccc',
        borderBottom: isActive ? '3px solid #a57f2c' : 'none',
        textDecoration: 'none',
        transition: 'all 0.2s ease-in-out',
        display: 'block',
        textAlign: 'center'
    });

    const modalStyle = {
        position: 'absolute',
        top: '50%', left: '50%',
        transform: 'translate(-50%, -50%)',
        width: '80%',
        maxWidth: 420,
        bgcolor: 'background.paper',
        boxShadow: 24,
        p: 4,
        borderRadius: 2,
    };

    return (
        <nav className="navbar navbar-expand-lg navbar-dark" style={{ backgroundColor: '#611232', padding: '1rem 1rem' }}>
            <NavLink className="navbar-brand" to="/">
                <img src={logo} alt="Logo" style={{ width: '160px' }} />
            </NavLink>

            <button
                className="navbar-toggler"
                type="button"
                onClick={() => setIsNavCollapsed(!isNavCollapsed)}
            >
                <span className="navbar-toggler-icon"></span>
            </button>

            <div className={`collapse navbar-collapse ${isNavCollapsed ? '' : 'show'}`}>
                <ul className="navbar-nav mx-auto">
                    {links.map(link => (
                        <li className="nav-item" key={link.path}>
                            <NavLink to={link.path} style={navLinkStyle}>
                                {link.label}
                            </NavLink>
                        </li>
                    ))}
                </ul>

                <div className="d-flex mt-2 mt-lg-0 justify-content-center justify-content-lg-end">
                    <button className="btn btn-outline-light me-2" onClick={() => setIsOpenLO(true)}>
                        <BsDoorOpen style={{ fontSize: '1.5rem' }} />
                    </button>
                    <button
                        className="btn btn-outline-light me-2"
                        onClick={() => navigate('/admin-profile')} // Asegúrate de tener esa ruta
                        title="Ver perfil"
                    >
                        <FontAwesomeIcon icon={faUserGear} style={{ fontSize: '1.5rem' }} />
                    </button>
                </div>
            </div>

            <Modal open={openLO} onClose={() => setIsOpenLO(false)}>
                <Box sx={modalStyle}>
                    <h5 style={{ color: '#611232' }}>Cerrar Sesión</h5>
                    <Divider sx={{ my: 2 }} />
                    <p className="text-center">¿Estás seguro de que deseas cerrar sesión?</p>
                    <div className="d-flex justify-content-between mt-4">
                        <button className="btn btn-secondary w-45" onClick={() => setIsOpenLO(false)}>Cancelar</button>
                        <button className="btn btn-danger w-45" onClick={handleLogout}>Cerrar Sesión</button>
                    </div>
                </Box>
            </Modal>
        </nav>
    );
}
