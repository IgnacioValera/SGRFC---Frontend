import React, { useEffect, useState, useRef } from "react";
import AdminTopNavBar from "./AdminTopNavBar";
import MonthSelector from "../RegionalUnit/RegionalUnitMonthSelector";
import { getAllTrainingsSummary } from "../../services/TrainingSummaryService";
import {
    downloadCombinedExcel,
    downloadAnnualExcel,
    downloadQuarterlyExcel,
} from "../../services/ExcelExportService";
import $ from "jquery";
import "datatables.net";
import "datatables.net-responsive";
import { BsDownload } from 'react-icons/bs';

export default function AdminSummary() {
    const getInitialQuarterDate = () => {
        const today = new Date();
        const currentMonth = today.getMonth();
        let quarterStartMonth;

        if (currentMonth >= 0 && currentMonth <= 2) {
            quarterStartMonth = 0; // Enero (Jan-Mar)
        } else if (currentMonth >= 3 && currentMonth <= 5) {
            quarterStartMonth = 3; // Abril (Apr-Jun)
        } else if (currentMonth >= 6 && currentMonth <= 8) {
            quarterStartMonth = 6; // Julio (Jul-Sep)
        } else {
            quarterStartMonth = 9; // Octubre (Oct-Dec)
        }
        return new Date(today.getFullYear(), quarterStartMonth, 1);
    };

    const [selectedQuarter, setSelectedQuarter] = useState({
        date: getInitialQuarterDate(),
        label: "",
    });

    const [trainings, setTrainings] = useState([]);
    const [loading, setLoading] = useState(false);
    const [downloading, setDownloading] = useState(false);
    const tableRef = useRef(null);
    const dataTableInstance = useRef(null);
    const [tableHeaders, setTableHeaders] = useState([]);
    const [tableKey, setTableKey] = useState(0);

    // Nuevo estado para controlar la visibilidad del modal de descarga
    const [showDownloadModal, setShowDownloadModal] = useState(false);

    const summaryHeaderTranslations = {
        expediente: "Expediente",
        trainingTypeName: "Nombre del tipo de capacitación",
        trainingType: "Tipo",
        modality: "Modalidad",
        administrativeUnitInforming: "Unidad administrativa",
        pac: "PAC",
        startDate: "Inicio",
        endDate: "Término",
        totalHours: "Horas",
        participantOperative: "Op.",
        participantMando: "Md.",
        totalCostsOperative: "Costo Op.",
        totalCostsMando: "Costo Md.",
        participantFemale: "M.",
        participantMale: "H.",
        trainingProvider: "Instancia",
        instructorName: "Nombre de la/el instructor",
        totalParticipantsRegistered: "Registrados",
        totalParticipantsEnd: "Finalizados",
        TotalCosts: "Costo Total",
    };

    let userId = null;
    try {
        userId = JSON.parse(localStorage.getItem("user"))?.id;
    } catch {
        userId = null;
    }
    if (!userId) {
        userId = localStorage.getItem("userId");
    }

    const fetchTrainings = async () => {
        if (!userId) {
            console.warn("User ID not found. Cannot fetch training data.");
            setTrainings([]);
            setLoading(false);
            setTableHeaders([]);
            setTableKey((prevKey) => prevKey + 1);
            return;
        }
        setLoading(true);
        setTableHeaders([]);
        setTrainings([]);
        setTableKey((prevKey) => prevKey + 1);

        try {
            const rawData = await getAllTrainingsSummary();

            const transformedData = rawData.map((item) => {
                const newItem = { ...item };

                if (newItem.costParticipantOperative !== undefined) {
                    newItem.totalCostsOperative = newItem.costParticipantOperative;
                    delete newItem.costParticipantOperative;
                }
                if (newItem.costParticipantMando !== undefined) {
                    newItem.totalCostsMando = newItem.costParticipantMando;
                    delete newItem.costParticipantMando;
                }

                newItem.TotalCosts = (newItem.totalCostsOperative || 0) + (newItem.totalCostsMando || 0);

                if (newItem.totalParticipantsEnded !== undefined) {
                    newItem.totalParticipantsEnd = newItem.totalParticipantsEnded;
                    delete newItem.totalParticipantsEnded;
                }

                return newItem;
            });

            setTrainings(transformedData);
            setTableHeaders(Object.keys(summaryHeaderTranslations));
        } catch (e) {
            console.error("Error al obtener capacitaciones:", e);
            setTrainings([]);
            setTableHeaders([]);
            alert("Error al cargar los datos de capacitación. Inténtelo de nuevo más tarde.");
        } finally {
            setLoading(false);
        }
    };

    const handleDownloadExcel = async (downloadFunction, successMessage, errorMessage, ...args) => {
        setDownloading(true);
        try {
            await downloadFunction(...args);
            alert(successMessage);
            setShowDownloadModal(false); // Cierra el modal al finalizar la descarga
        } catch (error) {
            console.error("Error en la descarga:", error);
            alert(errorMessage);
        } finally {
            setDownloading(false);
        }
    };

    const handleDownloadAllExcel = () => {
        handleDownloadExcel(
            downloadCombinedExcel,
            "Reporte combinado descargado exitosamente.",
            "Hubo un error al descargar el reporte combinado."
        );
    };

    const handleDownloadAnnualExcel = () => {
        const year = selectedQuarter.date.getFullYear();
        handleDownloadExcel(
            downloadAnnualExcel,
            `Reporte anual para ${year} descargado exitosamente.`,
            `Hubo un error al descargar el reporte anual para ${year}.`,
            year
        );
    };

    const handleDownloadQuarterlyExcel = () => {
        const year = selectedQuarter.date.getFullYear();
        const currentMonth = selectedQuarter.date.getMonth();
        let quarter;

        if (currentMonth >= 0 && currentMonth <= 2) {
            quarter = 1; // Primer trimestre (Jan-Mar)
        } else if (currentMonth >= 3 && currentMonth <= 5) {
            quarter = 2; // Segundo trimestre (Apr-Jun)
        } else if (currentMonth >= 6 && currentMonth <= 8) {
            quarter = 3; // Tercer trimestre (Jul-Sep)
        } else {
            quarter = 4; // Cuarto trimestre (Oct-Dec)
        }

        handleDownloadExcel(
            downloadQuarterlyExcel,
            `Reporte trimestral T${quarter} de ${year} descargado exitosamente.`,
            `Hubo un error al descargar el reporte trimestral para T${quarter} de ${year}.`,
            year,
            quarter
        );
    };

    useEffect(() => {
        fetchTrainings();
    }, []);

    useEffect(() => {
        const cleanupDataTable = () => {
            if (dataTableInstance.current) {
                if ($.fn.DataTable.isDataTable(tableRef.current)) {
                    dataTableInstance.current.destroy();
                }
                dataTableInstance.current = null;
            }
        };

        if (loading || !tableRef.current || tableHeaders.length === 0) {
            cleanupDataTable();
            return;
        }

        const year = selectedQuarter.date.getFullYear();
        const startMonth = selectedQuarter.date.getMonth();
        let quarterMonths0Indexed = [];
        if (startMonth === 0) quarterMonths0Indexed = [0, 1, 2];
        else if (startMonth === 3) quarterMonths0Indexed = [3, 4, 5];
        else if (startMonth === 6) quarterMonths0Indexed = [6, 7, 8];
        else if (startMonth === 9) quarterMonths0Indexed = [9, 10, 11];

        const currentFilteredTrainings = trainings.filter((t) => {
            const trainingYear = t.registrationYear;
            const trainingMonth = t.registrationMonth - 1;
            return trainingYear === year && quarterMonths0Indexed.includes(trainingMonth);
        });

        const rows = currentFilteredTrainings.map((t) => {
            const rowData = {};
            tableHeaders.forEach((header) => {
                let value = t[header];
                if (header === "pac") {
                    value = value === "NO PROGRAMADA" ? "NP" : value === "PROGRAMADA" ? "P" : value;
                } else if (header === "startDate" || header === "endDate") {
                    value = value ? new Date(value).toLocaleDateString() : "";
                } else if (["totalCostsOperative", "totalCostsMando", "TotalCosts"].includes(header)) {
                    value = typeof value === "number" ? `$${value.toFixed(2)}` : "$0.00";
                }
                rowData[header] = value;
            });
            return rowData;
        });

        const columnsConfig = tableHeaders.map((h) => ({
            title: summaryHeaderTranslations[h] || h,
            data: h,
            defaultContent: "",
            className:
                ["expediente", "trainingTypeName", "startDate", "endDate"].includes(h)
                    ? "all"
                    : "min-tablet",
        }));

        cleanupDataTable();

        dataTableInstance.current = $(tableRef.current).DataTable({
            data: rows,
            columns: columnsConfig,
            responsive: true,
            pageLength: 25,
            destroy: true,
            language: {
                search: "Buscar:",
                lengthMenu: "Mostrar _MENU_ entradas",
                info: "Mostrando _START_ a _END_ de _TOTAL_ entradas",
                infoEmpty: "Mostrando 0 a 0 de 0 entradas",
                infoFiltered: "(filtrado de _MAX_ entradas totales)",
                paginate: {
                    first: "Primero",
                    last: "Último",
                    next: "Siguiente",
                    previous: "Anterior",
                },
                zeroRecords: "No se encontraron registros",
                emptyTable: "No hay capacitaciones para el trimestre seleccionado",
                loadingRecords: "Cargando...",
                processing: "Procesando...",
            },
            rowCallback: function (row, data) {
                $(row).removeClass("row-presencial row-distancia row-alerta");
                $(row).css({ color: "", fontWeight: "" });

                if (data.modality === "PRESENCIAL") {
                    $(row).addClass("row-presencial");
                } else if (data.modality === "EN LINEA" || data.modality === "HIBRIDO") {
                    $(row).addClass("row-distancia");
                }

                let asistencia = data.attendancePercentage;
                if (typeof asistencia === "string" && asistencia.includes("%")) {
                    asistencia = parseFloat(asistencia) / 100;
                } else if (typeof asistencia === "string") {
                    asistencia = parseFloat(asistencia);
                }

                const qualification = data.qualification;

                if (
                    (asistencia !== undefined && asistencia < 0.8) ||
                    (qualification !== undefined && Number(qualification) <= 5)
                ) {
                    $(row).addClass("row-alerta");
                }
            },
        });

        return cleanupDataTable;
    }, [trainings, selectedQuarter, tableHeaders, loading, tableKey]);

    return (
        <div>
            <AdminTopNavBar />
            <div className="container-fluid-data-capture px-0 transparent-bg">
                <div className="d-flex month-container flex-md-row justify-content-center align-items-center mb-0">
                    <MonthSelector
                        selectedQuarter={selectedQuarter}
                        onQuarterSelect={setSelectedQuarter}
                    />
                    {/* Botón para abrir el modal */}
                    <button
                        className="btn btn-primary ms-md-3 mt-3 mt-md-0"
                        onClick={() => setShowDownloadModal(true)} // Abre el modal
                        title='Exportar'
                    >
                        <i className="bi bi-file-earmark-excel"></i>
                        <BsDownload />
                    </button>
                </div>

                {loading ? (
                    <div className="d-flex justify-content-center align-items-center py-3" style={{ height: "50vh" }}>
                        <div className="spinner-border text-primary" role="status">
                            <span className="visually-hidden">Cargando capacitaciones...</span>
                        </div>
                        <span className="ms-2">Cargando capacitaciones...</span>
                    </div>
                ) : (
                    <div
                        key={`table-wrapper-${tableKey}`}
                        className="table-responsive"
                        style={{
                            maxHeight: "calc(100vh - 155px)",
                            overflowY: "auto",
                            position: "relative",
                        }}
                    >
                        <table ref={tableRef} className="display responsive nowrap" style={{ width: "100%" }}>
                            <thead>
                                <tr>
                                    {tableHeaders.length > 0 ? (
                                        tableHeaders.map((h) => (
                                            <th key={h}>{summaryHeaderTranslations[h] || h}</th>
                                        ))
                                    ) : (
                                        <th>Cargando...</th>
                                    )}
                                </tr>
                            </thead>
                            <tbody>{/* DataTables will populate this tbody */}</tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* --- MODAL DE DESCARGA DE EXCEL --- */}
            {showDownloadModal && ( // Renderiza el modal solo si showDownloadModal es true
                <div
                    className="modal fade show d-block" // show y d-block para hacerlo visible
                    tabIndex="-1"
                    role="dialog"
                    aria-labelledby="excelDownloadModalLabel"
                    aria-hidden="true"
                    style={{ backgroundColor: "rgba(0,0,0,0.5)" }} // Fondo semi-transparente
                >
                    <div className="modal-dialog modal-dialog-centered" role="document">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title" id="excelDownloadModalLabel">
                                    Exportar Reportes de Capacitación
                                </h5>
                                <button
                                    type="button"
                                    className="btn-close"
                                    aria-label="Cerrar"
                                    onClick={() => setShowDownloadModal(false)} // Cierra el modal
                                    disabled={downloading} // Deshabilita el botón de cerrar durante la descarga
                                ></button>
                            </div>
                            <div className="modal-body text-center">
                                <p>Selecciona el tipo de reporte que deseas descargar:</p>
                                <div className="d-grid gap-2"> {/* d-grid y gap-2 para los botones apilados */}
                                    <button
                                        className="btn btn-success"
                                        onClick={handleDownloadAllExcel}
                                        disabled={downloading}
                                    >
                                        {downloading ? (
                                            <>
                                                <span
                                                    className="spinner-border spinner-border-sm"
                                                    role="status"
                                                    aria-hidden="true"
                                                ></span>
                                                <span className="ms-2">Descargando Todo...</span>
                                            </>
                                        ) : (
                                            <>
                                                <i className="bi bi-file-earmark-excel"></i> Descargar Reporte Completo
                                            </>
                                        )}
                                    </button>
                                    <button
                                        className="btn btn-info"
                                        onClick={handleDownloadAnnualExcel}
                                        disabled={downloading}
                                    >
                                        {downloading ? (
                                            <>
                                                <span
                                                    className="spinner-border spinner-border-sm"
                                                    role="status"
                                                    aria-hidden="true"
                                                ></span>
                                                <span className="ms-2">Descargando Anual...</span>
                                            </>
                                        ) : (
                                            <>
                                                <i className="bi bi-file-earmark-excel"></i> Descargar Reporte Anual
                                                ({selectedQuarter.date.getFullYear()})
                                            </>
                                        )}
                                    </button>
                                    <button
                                        className="btn btn-primary"
                                        onClick={handleDownloadQuarterlyExcel}
                                        disabled={downloading}
                                    >
                                        {downloading ? (
                                            <>
                                                <span
                                                    className="spinner-border spinner-border-sm"
                                                    role="status"
                                                    aria-hidden="true"
                                                ></span>
                                                <span className="ms-2">Descargando Trimestral...</span>
                                            </>
                                        ) : (
                                            <>
                                                <i className="bi bi-file-earmark-excel"></i> Descargar Reporte Trimestral
                                                (T
                                                {selectedQuarter.date.getMonth() <= 2
                                                    ? 1
                                                    : selectedQuarter.date.getMonth() <= 5
                                                        ? 2
                                                        : selectedQuarter.date.getMonth() <= 8
                                                            ? 3
                                                            : 4}
                                                -{selectedQuarter.date.getFullYear()})
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={() => setShowDownloadModal(false)}
                                    disabled={downloading}
                                >
                                    Cerrar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            {/* --- FIN MODAL DE DESCARGA DE EXCEL --- */}
        </div>
    );
}