import React, { useState, useEffect, useMemo } from 'react';

const capitalize = (str) => str.charAt(0).toUpperCase() + str.slice(1);

const getQuarterLabel = (quarterIndex, year) => {
    const startMonth = quarterIndex * 3;
    const endMonth = startMonth + 2;
    const startLabel = capitalize(new Date(year, startMonth).toLocaleString('es-MX', { month: 'long' }));
    const endLabel = capitalize(new Date(year, endMonth).toLocaleString('es-MX', { month: 'long' }));
    return `${startLabel} - ${endLabel} ${year}`;
};

const MonthSelector = ({ selectedQuarter, onQuarterSelect }) => {
    const currentYear = new Date().getFullYear();
    const MIN_YEAR = Math.max(2000, currentYear - 25);

    const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

    // Inicializar selectedYear con el año de selectedQuarter (prop)
    const [selectedYear, setSelectedYear] = useState(selectedQuarter.date.getFullYear());

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth <= 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Sincronizar selectedYear con selectedQuarter si la prop cambia
    useEffect(() => {
        if (selectedQuarter && selectedQuarter.date) {
            setSelectedYear(selectedQuarter.date.getFullYear());
        }
    }, [selectedQuarter]);

    const yearOptions = useMemo(() => {
        const years = [];
        for (let y = currentYear; y >= MIN_YEAR; y--) {
            years.push(y);
        }
        return years;
    }, [currentYear]);

    const quarters = useMemo(() => {
        return Array.from({ length: 4 }, (_, i) => {
            const date = new Date(selectedYear, i * 3, 1);
            return {
                date,
                label: getQuarterLabel(i, selectedYear),
            };
        });
    }, [selectedYear]);

    const isSameQuarter = (date1, date2) => {
        if (!(date1 instanceof Date) || !(date2 instanceof Date)) return false;
        return (
            date1.getFullYear() === date2.getFullYear() &&
            Math.floor(date1.getMonth() / 3) === Math.floor(date2.getMonth() / 3)
        );
    };

    const handleSelectQuarter = (quarterObj) => {
        onQuarterSelect(quarterObj);
    };

    // Notificar al padre (onQuarterSelect) cuando el año cambia
    const handleYearChange = (e) => {
        const newYear = parseInt(e.target.value);
        setSelectedYear(newYear);

        const currentQuarterIndex = Math.floor(selectedQuarter.date.getMonth() / 3);
        const newQuarterDate = new Date(newYear, currentQuarterIndex * 3, 1);

        onQuarterSelect({
            date: newQuarterDate,
            label: getQuarterLabel(currentQuarterIndex, newYear)
        });
    };

    const handleQuarterChange = (e) => {
        const quarterIndex = parseInt(e.target.value);
        onQuarterSelect(quarters[quarterIndex]);
    };

    return (
        <div
            className="month-container"
            style={{
                padding: '10px 0', // Reducido de 15px a 10px de padding vertical
                fontFamily: '"Nunito", "Quicksand", "Lato", "Verdana", sans-serif',
            }}
        >
            {isMobile ? (
                // Vista móvil: dos selects alineados horizontalmente
                <div
                    className="d-flex justify-content-between align-items-center"
                    style={{ gap: '10px'}} // Gap ligeramente reducido
                >
                    <select
                        value={selectedYear}
                        onChange={handleYearChange}
                        className="form-select"
                        style={{
                            fontSize: '13px', // Reducido de 14px a 13px
                            padding: '4px 8px', // Reducido de 6px a 4px de padding vertical
                            borderRadius: '5px', // Ligeramente más pequeño
                            border: '1px solid #ccc',
                            width: '48%',
                        }}
                    >
                        {yearOptions.map((y) => (
                            <option key={y} value={y}>
                                {y}
                            </option>
                        ))}
                    </select>

                    <select
                        value={quarters.findIndex((q) => isSameQuarter(q.date, selectedQuarter?.date))}
                        onChange={handleQuarterChange}
                        className="form-select"
                        style={{
                            fontSize: '13px', // Reducido de 14px a 13px
                            padding: '4px 8px', // Reducido de 6px a 4px de padding vertical
                            borderRadius: '5px', // Ligeramente más pequeño
                            border: '1px solid #ccc',
                            width: '48%',
                        }}
                    >
                        {quarters.map((quarterObj, index) => (
                            <option key={index} value={index}>
                                {quarterObj.label}
                            </option>
                        ))}
                    </select>
                </div>
            ) : (
                // Vista desktop: año a la izquierda y botones de trimestre a la derecha
                <div className="row align-items-center justify-content-center g-2"> {/* Gap ligeramente reducido */}
                    <div className="col-auto">
                        <select
                            value={selectedYear}
                            onChange={handleYearChange}
                            className="form-select"
                            style={{
                                fontSize: '15px', // Reducido de 16px a 15px
                                padding: '6px 10px', // Reducido de 8px a 6px de padding vertical
                                borderRadius: '5px', // Ligeramente más pequeño
                                border: '1px solid #ccc',
                                minWidth: '110px', // Ligeramente más estrecho
                            }}
                        >
                            {yearOptions.map((y) => (
                                <option key={y} value={y}>
                                    {y}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="col-auto d-flex flex-wrap justify-content-center" style={{ gap: '10px' }}> {/* Gap ligeramente reducido */}
                        {quarters.map((quarterObj, index) => (
                            <span
                                key={index}
                                onClick={() => handleSelectQuarter(quarterObj)}
                                style={{
                                    cursor: 'pointer',
                                    fontSize: '15px', // Reducido de 16px a 15px
                                    padding: '5px 10px', // Reducido de 6px a 5px de padding vertical
                                    borderRadius: '3px', // Ligeramente más pequeño
                                    transition: 'all 0.3s ease',
                                    color: isSameQuarter(quarterObj.date, selectedQuarter?.date)
                                        ? 'rgb(97, 18, 50)'
                                        : 'white'
                                }}
                            >
                                {quarterObj.label}
                            </span>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default MonthSelector;