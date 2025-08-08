import React, { useState, useEffect, useMemo } from 'react';

const YearSelector = ({ selectedYear, onYearSelect }) => {
    const currentYear = new Date().getFullYear();
    const MIN_YEAR = Math.max(2000, currentYear - 25); // Siempre desde 2000 como mínimo

    const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth <= 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const yearOptions = useMemo(() => {
        const years = [];
        for (let y = currentYear; y >= MIN_YEAR; y--) {
            years.push(y);
        }
        return years;
    }, [currentYear]);

    const handleChange = (e) => {
        const year = parseInt(e.target.value);
        onYearSelect(year);
    };

    return (
        <div
            className="d-flex justify-content-left"
            style={{
                padding: '10px 0',
                borderLeft: '20px solid transparent', // <-- aquí defines el borde
                fontFamily: '"Nunito", "Quicksand", "Lato", "Verdana", sans-serif',
            }}
        >
            <select
                value={selectedYear}
                onChange={handleChange}
                className="form-select"
                style={{
                    width: isMobile ? '100%' : '200px',
                    fontSize: '16px',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: '1px solid #ccc',
                }}
                aria-label="Seleccionar año"
            >
                {yearOptions.map((y) => (
                    <option key={y} value={y}>
                        {y}
                    </option>
                ))}
            </select>
        </div>
    );
};

export default YearSelector;
