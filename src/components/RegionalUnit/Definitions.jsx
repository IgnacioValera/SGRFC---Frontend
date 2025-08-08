import React, { useState } from 'react';
import RegionalUnitTopNavBar from "./RegionalUnitTopNavBar";

// 1. Datos de las definiciones (se mantienen igual)
const modalitiesData = [
    { text: "Presencial", definition: "Se lleva a cabo en un aula, apoyada con material didáctico diseñado para el desarrollo de la acción de capacitación, en donde el facilitador se encuentra presente ante el grupo al momento de impartir la capacitación. La mayor parte de la exposición corre a cargo del facilitador y pueden o no existir casos prácticos o dinámicas grupales." },
    { text: "A distancia", definition: "El personal es capacitado a través del uso de la tecnología de la información: en línea, mediante software instruccional, a través de Internet, vía satélite, videoconferencias utilizando las salas Eva o cualquier otra destinada para estos efectos. El capacitando puede administrar su tiempo para la capacitación y el apoyo y la asesorías requeridas se dan por medio electrónico. Para este caso se considerará una acción por cada participante que lo toma." },
    { text: "Mixta", definition: "El personal es capacitado de manera presencial y a distancia." },
];

const typesData = [
    { text: "Curso", definition: "Conjunto de actividades de enseñanza-aprendizaje para adquirir o actualizar conocimientos." },
    { text: "Taller", definition: "Técnica de aprendizaje participativo con desarrollo de habilidades prácticas." },
    { text: "Seminario", definition: "Actividad grupal intensiva con planeación, resumen y evaluación de sesiones." },
    { text: "Conferencia", definition: "Situación grupal donde un expositor pronuncia un discurso ante un auditorio." },
    { text: "Diplomado", definition: "Proceso de educación formal estructurado en unidades de enseñanza-aprendizaje sobre un tema." },
    { text: "Foro", definition: "Espacio de discusión abierta para compartir información y retroalimentación." },
    { text: "Mesa Redonda", definition: "Encuentro entre varias personas para debatir sobre un asunto de interés común." },
];

const pacsData = [
    { text: "Programada", definition: "Implica que su ejecución sigue un plan preestablecido." },
    { text: "No programada", definition: "Surge de manera imprevista o en respuesta a una necesidad o situación emergente." },
];

const actionsData = [
    { text: "Interna", definition: "Implica que involucra solo a miembros o recursos propios de la entidad, sin participación de agentes externos." },
    { text: "Externa", definition: "Implica una interacción o dependencia con elementos ajenos a la propia entidad." },
];

// 2. Objeto de estilos para la tabla y sus elementos
const styles = {
    container: {
        maxWidth: '950px',
        margin: '40px auto',
        padding: '20px',
        backgroundColor: '#f9f9f9',
        borderRadius: '10px',
        boxShadow: '0 4px 8px rgba(0, 0, 0, 0.1)',
        fontFamily: 'Arial, sans-serif',
        maxHeight: '560px', // Altura máxima para el contenedor
        overflowY: 'auto',  // Habilita el scroll vertical si el contenido excede la altura máxima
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
    thTd: { // Estilo base para th y td
        padding: '15px',
        textAlign: 'left',
        borderBottom: '1px solid #ddd',
    },
    th: {
        backgroundColor: '#a57f2c',
        color: 'white',
        fontWeight: 'bold',
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
    },
    // Estilos para filas
    rowDefault: {
        backgroundColor: 'transparent',
        transition: 'background-color 0.3s ease',
    },
    rowEven: {
        backgroundColor: '#f2f2f2',
    },
    // Nota: rowHover ya no es necesario si no hay hover en la fila
    // Estilo para celdas clickeables (que mostrarán una definición)
    clickableCell: {
        fontWeight: '600',
        cursor: 'pointer', // Cambia el cursor para indicar que es clickeable
        position: 'relative', // Para el ícono de expansión
        padding: '15px', // Asegura el padding en las celdas de contenido
        backgroundColor: 'transparent', // Asegura que no haya color de fondo extra
        transition: 'background-color 0.3s ease', // Transición para hover directo en la celda
    },
    clickableCellHover: { // Nuevo estilo para hover en la celda clickeable
        backgroundColor: '#e0e0e0',
    },
    // Estilos para la fila expandida (definición)
    expandedDefinitionRow: {
        backgroundColor: '#fafafa', // Un color ligeramente diferente para la fila expandida
        fontSize: '0.95em',
        color: '#444',
        borderBottom: '1px solid #ddd',
        fontStyle: 'italic',
        lineHeight: '1.5',
    },
    expandIcon: {
        marginLeft: '10px', // Espacio entre el texto y el ícono
        fontWeight: 'bold',
        color: '#a57f2c',
        fontSize: '1.2em',
        transition: 'transform 0.2s ease-in-out',
        display: 'inline-block', // Permite rotar el ícono
        verticalAlign: 'middle', // Alinea el ícono con el texto
    },
    expandedIcon: {
        transform: 'rotate(90deg)', // Rota el ícono cuando está expandido
    },
    // Nuevos estilos para los títulos de sección
    sectionTitle: {
        backgroundColor: '#FCF8ED', // Un fondo diferente para los títulos de sección
        color: '#a57f2c',
        fontWeight: 'bold',
        padding: '10px 15px',
        textAlign: 'center',
        borderBottom: '2px solid #a57f2c',
        textTransform: 'uppercase',
        letterSpacing: '1px',
    }
};

// 3. Componente Definitions
export default function Definitions() {
    // Estado para manejar qué celda está expandida para la definición
    const [expandedItem, setExpandedItem] = useState(null);
    // Estado para manejar el hover en la celda (si no queremos en la fila completa)
    const [hoveredCell, setHoveredCell] = useState(null);


    // Función para manejar el clic en un término
    const handleItemClick = (section, index, definition) => {
        if (definition) {
            if (expandedItem && expandedItem.section === section && expandedItem.index === index) {
                setExpandedItem(null);
            } else {
                setExpandedItem({ section, index, definition });
            }
        }
    };

    // Función auxiliar para renderizar una sección de la tabla
    const renderSection = (title, dataArray, sectionKey) => (
        <>
            <tr>
                <td colSpan="1" style={{ ...styles.thTd, ...styles.sectionTitle }}> {/* colSpan="1" ahora */}
                    {title}
                </td>
            </tr>
            {dataArray.map((item, index) => {
                const isHovered = hoveredCell && hoveredCell.section === sectionKey && hoveredCell.index === index;
                const cellStyle = isHovered ? { ...styles.clickableCell, ...styles.clickableCellHover } : styles.clickableCell;

                return (
                    <React.Fragment key={`${sectionKey}-${index}`}>
                        <tr
                            // Ya no necesitamos onMouseEnter/onMouseLeave en la fila completa si manejamos el hover por celda
                        >
                            <td
                                style={cellStyle}
                                onClick={() => handleItemClick(sectionKey, index, item.definition)}
                                onMouseEnter={() => setHoveredCell({ section: sectionKey, index: index })}
                                onMouseLeave={() => setHoveredCell(null)}
                            >
                                {item.text}
                                {expandedItem && expandedItem.section === sectionKey && expandedItem.index === index && (
                                    <span style={{ ...styles.expandIcon, ...styles.expandedIcon }}>&#9658;</span>
                                )}
                            </td>
                        </tr>
                        {/* Fila de definición expandida */}
                        {expandedItem && expandedItem.section === sectionKey && expandedItem.index === index && (
                            <tr>
                                <td colSpan="1" style={{ ...styles.thTd, ...styles.expandedDefinitionRow }}> {/* colSpan="1" ahora */}
                                    <strong>Definición de {item.text}:</strong> {item.definition}
                                </td>
                            </tr>
                        )}
                    </React.Fragment>
                );
            })}
        </>
    );

    return (
        <div>
            {/* Barra de navegación superior */}
            <RegionalUnitTopNavBar />

            {/* Contenedor principal de la tabla de definiciones */}
            <div style={styles.container}>
                <table style={styles.table}>
                    <thead>
                        <tr>
                            <th style={{ ...styles.thTd, ...styles.th }}>Término y Definición</th> {/* Encabezado único */}
                        </tr>
                    </thead>
                    <tbody>
                        {renderSection("Modalidades", modalitiesData, "modalities")}
                        {renderSection("Tipos de Acción", typesData, "types")}
                        {renderSection("PACs", pacsData, "pacs")}
                        {renderSection("Acciones", actionsData, "actions")}
                    </tbody>
                </table>
            </div>
        </div>
    );
}