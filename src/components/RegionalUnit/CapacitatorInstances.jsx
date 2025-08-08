import React from 'react';
import RegionalUnitTopNavBar from "./RegionalUnitTopNavBar";

const instancesData = [
    {
        instancia: "CAPUFE",
        rfc: "CFP6307036N8",
        correo: "demartinezm@capufe.gob.mx",
        telefono: "7773292100",
        lugar: "VIDEOCONFERENCIA TELMEX"
    },

    {
        instancia: "Consejo nacional para prevenir la discriminación",
        rfc: "CPE110225EP6",
        correo: "quejas@conapred.org.mx",
        telefono: "55 52 62 14 90",
        lugar: "CONECTATE CURSOS A DISTANCIA"
    },

    {
        instancia: "Fundación Carlos Slim",
        rfc: "XAXX010101000",
        correo: "carlos.slim@gmail.com",
        telefono: "55 1103 7300",
        lugar: "CAPACITATE PARA EL EMPLEO"
    },

    {
        instancia: "Insituto Méxicano del seguro social",
        rfc: "IMS421231I45",
        correo: "contacto.ece@imss.gob.mx",
        telefono: "55 5238 2700",
        lugar: "CLIMSS"
    },

    {
        instancia: "Instituto nacional de las mujeres",
        rfc: "INM0101121P2",
        correo: "jorivera@inmujeres.gob.mx",
        telefono: "800 966 3866",
        lugar: "PuntoGenero Formación para la igualdad"
    },

];

const styles = {
    container: {
        maxWidth: '950px',
        margin: '40px auto',
        padding: '20px',
        backgroundColor: '#f9f9f9',
        borderRadius: '10px',
        boxShadow: '0 4px 8px rgba(0, 0, 0, 0.1)',
        fontFamily: 'Arial, sans-serif',
        maxHeight: '600px',
        overflowY: 'auto',
    },
    h2: {
        textAlign: 'center',
        color: '#333',
        marginBottom: '25px',
        fontSize: '2em',
        fontWeight: '600',
        borderBottom: '2px solid #eee',
        paddingBottom: '10px',
    },
    table: {
        width: '100%',
        borderCollapse: 'collapse',
        marginTop: '20px',
    },
    thTd: {
        padding: '15px',
        textAlign: 'left',
        borderBottom: '1px solid #ddd',
    },
    th: {
        backgroundColor: '#a57f2c', // Tu color amarillo oscuro
        color: 'white',
        fontWeight: 'bold',
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
    },
    rowDefault: {
        backgroundColor: 'transparent',
        transition: 'background-color 0.3s ease',
    },
    rowEven: {
        backgroundColor: '#f2f2f2',
    },
    rowHover: {
        backgroundColor: '#e0e0e0', // Gris claro para hover
    },
    cellText: { // Estilo para el texto dentro de las celdas de datos
        color: '#333',
        fontSize: '0.95em',
    }
};

export default function CapacitatorInstances() {
    const [hoveredRowId, setHoveredRowId] = React.useState(null);

    return (
        <div>
            <RegionalUnitTopNavBar />
            <div style={styles.container}>
                <h2 style={styles.h2}>Registro de Instancias Capacitadoras</h2>
                <table style={styles.table}>
                    <thead>
                        <tr>
                            <th style={{ ...styles.thTd, ...styles.th }}>Instancia</th>
                            <th style={{ ...styles.thTd, ...styles.th }}>RFC</th>
                            <th style={{ ...styles.thTd, ...styles.th }}>Correo</th>
                            <th style={{ ...styles.thTd, ...styles.th }}>Teléfono</th>
                            <th style={{ ...styles.thTd, ...styles.th }}>Lugar de Impartición</th>
                        </tr>
                    </thead>
                    <tbody>
                        {instancesData.map((instance, index) => {
                            const isHovered = hoveredRowId === index;
                            const baseRowStyle = index % 2 === 0 ? styles.rowDefault : { ...styles.rowDefault, ...styles.rowEven };
                            const currentRowStyle = isHovered ? { ...baseRowStyle, ...styles.rowHover } : baseRowStyle;

                            return (
                                <tr
                                    key={index}
                                    style={{ ...styles.thTd, ...currentRowStyle }}
                                    onMouseEnter={() => setHoveredRowId(index)}
                                    onMouseLeave={() => setHoveredRowId(null)}
                                >
                                    <td style={styles.cellText}>{instance.instancia}</td>
                                    <td style={styles.cellText}>{instance.rfc}</td>
                                    <td style={styles.cellText}>{instance.correo}</td>
                                    <td style={styles.cellText}>{instance.telefono}</td>
                                    <td style={styles.cellText}>{instance.lugar}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}