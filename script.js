
        let previousFilterValues = {};
        let selectedColumns = [];
        let columnTypesCache = {}; 
        let parsedDatesCache = []; 
        $(document).ready(function () {
            const table = $('#example1').DataTable({
                responsive: true,
                autoWidth: false,
                lengthChange: true,
                deferRender: true,
                scrollY: '60vh',
                scrollCollapse: true,
                scroller: true,
                order: [],
                language: {
                    url: "//cdn.datatables.net/plug-ins/1.13.6/i18n/tr.json"
                },
                lengthMenu: [[10, 25, 50, 100, -1], [10, 25, 50, 100, "Tümü"]],
                pageLength: 10,
                paging: true,
                buttons: [
                    {
                        extend: "copy",
                        text: '<i class="fas fa-copy"></i>',
                        titleAttr: "Kopyala",
                        className: "btn-copy"
                    },
                    {
                        text: '<i class="fas fa-filter"></i> Filtrele',
                        titleAttr: "Filtreleme seçeneklerini aç",
                        className: "customf-filter-button",
                        action: function () {
                            setTimeout(() => {
                                populateColumnSelector("example1");
                                generateCustomfFilterForm("example1");
                                $('#customf-filter-modal').show();
                                activateSelect2();
                            }, 100);
                        }
                    }
                ],
                dom: 'Bfrtip'
            });
            cacheColumnDataAndTypes("example1");
        });

function activateSelect2() {
    if ($('#columnSelector').data('select2')) {
        $('#columnSelector').select2('destroy');
    }
    if ($('#columnSelector option[value="select-all-option"]').length === 0) {
        $('#columnSelector').prepend('<option value="select-all-option">Tümünü Seç</option>');
    }
    $('#columnSelector').select2({
        placeholder: "Filtrelenecek sütunları seçin...",
        width: '100%',
        multiple: true,
        dropdownParent: $('#customf-filter-modal .customf-modal-content'),
        templateResult: function (data) {
            if (data.id === 'select-all-option') {
                return $('<span><i class="fas fa-check-double"></i> Tümünü Seç</span>');
            }
            return data.text;
        },
        templateSelection: function (data) {
            if (data.id === 'select-all-option') {
                const totalSelectableOptions = $('#columnSelector option').not('[value="select-all-option"]').length;
                const currentSelectedCount = $('#columnSelector').val() ? $('#columnSelector').val().length : 0;
                if (currentSelectedCount === totalSelectableOptions) {
                    return `Tümü Seçili (${totalSelectableOptions})`;
                }
                return `(${currentSelectedCount}/${totalSelectableOptions}) Sütun Seçili`;
            }
            return data.text;
        }
    });
    $('#columnSelector').on('select2:select', function (e) {
        const selectedId = e.params.data.id;
        if (selectedId === 'select-all-option') {
            const $selector = $(this);
            const allOptions = $selector.find('option').not('[value="select-all-option"]').map(function () {
                return $(this).val();
            }).get();
            $selector.val(allOptions).trigger('change');
            $selector.select2('close');
        }
    });
    $('#columnSelector').on('select2:unselect', function (e) {
        const unselectedId = e.params.data.id;
        if (unselectedId === 'select-all-option') {
            $(this).val(null).trigger('change');
        }
    });
}

function populateColumnSelector(tableId) {
    const table = $(`#${tableId}`).DataTable();
    const columns = table.columns().header().toArray();
    const selector = $('#columnSelector');
    selector.empty();
    columns.forEach((col, index) => {
        const colName = $(col).text().trim();
        if (colName && colName !== "İşlemler") {

            const selectedAttr = previousFilterValues.hasOwnProperty(index) ? 'selected' : '';
            selector.append(`<option value="${index}" ${selectedAttr}>${colName}</option>`);
        }
    });
    selector.trigger('change.select2');
    const totalSelectableOptions = $('#columnSelector option').not('[value="select-all-option"]').length;
    const currentSelectedCount = Object.keys(previousFilterValues).length;
    if (currentSelectedCount > 0 && currentSelectedCount === totalSelectableOptions) {
        selector.find('option[value="select-all-option"]').prop('selected', true);
        selector.trigger('change.select2');
    }
}

function generateCustomfFilterForm(tableId) {
    try {
        const table = $(`#${tableId}`).DataTable();
        const columns = table.columns().header().toArray();
        const selectedIndexes = $('#columnSelector').val()?.map(Number) || [];
        let formHtml = "";
        selectedIndexes.forEach(index => {
            try {
                const col = columns[index];
                const colName = $(col).text().trim();
                if (!colName || colName === "İşlemler") return;

                const columnType = columnTypesCache[index] || 'text';
             
                const prev = previousFilterValues[index] || {};

                formHtml += `<div class="customf-input-group"><label>${colName}</label>`;
                if (columnType === 'date') {                
                    const startVal = (prev['date'] && prev['date'].start) ? prev['date'].start : '';
                    const endVal = (prev['date'] && prev['date'].end) ? prev['date'].end : '';
                    formHtml += `<div class="customf-inline-inputs">`;
                    formHtml += `<input type="datetime-local" class="filter-input" data-type="date-start" data-index="${index}" value="${startVal}">`;
                    formHtml += `<input type="datetime-local" class="filter-input" data-type="date-end" data-index="${index}" value="${endVal}">`;
                    formHtml += `</div>`;
                } else if (columnType === 'number') {
                    const min = (prev['range'] && !isNaN(prev['range'][0])) ? prev['range'][0] : '';
                    const max = (prev['range'] && !isNaN(prev['range'][1])) ? prev['range'][1] : '';
                    formHtml += `<div class="customf-inline-inputs">`;
                    formHtml += `<input type="number" class="filter-input" data-type="range" data-index="${index}" placeholder="Min" value="${min}">`;
                    formHtml += `<input type="number" class="filter-input" data-type="range" data-index="${index}" placeholder="Max" value="${max}">`;
                    formHtml += `</div>`;
                } else {
                    const allDataForColumn = table.column(index).data().toArray();
                    const sampleForSelect = allDataForColumn.slice(0, Math.min(allDataForColumn.length, 500)).map(cell => {
                        const tempDiv = document.createElement('div');
                        tempDiv.innerHTML = cell;
                        return (tempDiv.textContent || tempDiv.innerText || "").trim();
                    }).filter(v => v);
                    const uniqueValues = [...new Set(sampleForSelect)];
                    const useSelect = uniqueValues.length > 0 && uniqueValues.length <= 10;

                    if (useSelect) {
                        formHtml += `<select class="filter-input" data-type="select" data-index="${index}">`;
                        formHtml += `<option value="">Tümü</option>`;
                        uniqueValues.forEach(val => {
                            const selected = (prev['select'] === val) ? 'selected' : '';
                            formHtml += `<option value="${val}" ${selected}>${val}</option>`;
                        });
                        formHtml += `</select>`;
                    } else {
                        const val = prev['text'] || '';
                        formHtml += `<input type="text" class="filter-input" data-type="text" data-index="${index}" placeholder="Metin giriniz" value="${val}">`;
                    }
                }
                formHtml += `</div>`;
            } catch (e) {
                console.error(`Sütun işleme hatası (index ${index}):`, e);
            }
        });
        $('#customf-dynamic-filter-form').html(formHtml || getEmptyPlaceholder());
    } catch (e) {
        console.error("Filtre formu oluşturma hatası:", e);
        $('#customf-dynamic-filter-form').html('<div class="alert alert-danger">Filtre oluşturulurken hata oluştu</div>');
    }
}

function getEmptyPlaceholder() {
    return `
                <div class="empty-placeholder">
                    <i class="fas fa-sliders-h"></i><br>
                    <b>Filtrelemek istediğiniz sütunları seçin.</b>
                    <div style="font-size:13px; margin-top: 6px;">Yukarıdaki listeden bir veya daha fazla sütun seçin.</div>
                </div>
            `;
}

$('#customf-clear-filter').on('click', function () {
    $('#columnSelector').val(null).trigger('change');
    previousFilterValues = {}; 
    generateCustomfFilterForm("example1");
    $.fn.dataTable.ext.search = [];
    $('#example1').DataTable().draw();
});

$(document).on('change', '#columnSelector', function () {
    setTimeout(() => {
        generateCustomfFilterForm("example1");
    }, 100);
});

$('#customf-apply-filter').on('click', function () {
    try {
        const table = $('#example1').DataTable();
        selectedColumns = $('#columnSelector').val()?.map(Number) || [];


        const currentActiveFilters = {};

        $('.filter-input').each(function () {
            const type = $(this).data('type');
            const index = parseInt($(this).data('index'));
            const value = $(this).val().trim();

            if (value) {
                if (!currentActiveFilters[index]) currentActiveFilters[index] = {};
                if (type === 'range') {
                    const inputs = $(`input[data-type="range"][data-index="${index}"]`);
                    currentActiveFilters[index][type] = [
                        parseFloat(inputs.eq(0).val().replace(',', '.')) || -Infinity,
                        parseFloat(inputs.eq(1).val().replace(',', '.')) || Infinity
                    ];
                } else if (type === 'date-start' || type === 'date-end') {
                    if (!currentActiveFilters[index]['date']) currentActiveFilters[index]['date'] = { start: null, end: null };
                    if (type === 'date-start') currentActiveFilters[index]['date'].start = value; 
                    if (type === 'date-end') currentActiveFilters[index]['date'].end = value;
                } else {
                    currentActiveFilters[index][type] = value;
                }
            }
        });
      
        previousFilterValues = {}; 
        for (const index in currentActiveFilters) {
            if (currentActiveFilters.hasOwnProperty(index)) {
                previousFilterValues[index] = currentActiveFilters[index];
            }
        }


        $.fn.dataTable.ext.search = [];

        $.fn.dataTable.ext.search.push(function (settings, rowData, dataIndex) {
            let pass = true;

            const cleanedRowData = {};
            selectedColumns.forEach(idx => {
                if (columnTypesCache[idx] !== 'ignored') {
                    const cell = rowData[idx];
                    const tempDiv = document.createElement('div');
                    tempDiv.innerHTML = cell;
                    cleanedRowData[idx] = (tempDiv.textContent || tempDiv.innerText || "").trim();
                }
            });

            for (const index in previousFilterValues) { 
                if (!previousFilterValues.hasOwnProperty(index)) continue;

                const filtersForColumn = previousFilterValues[index]; 
                const colIndex = parseInt(index);
                const columnType = columnTypesCache[colIndex];

                switch (columnType) {
                    case 'date':
                        const dateFilters = filtersForColumn['date'];
                        if (dateFilters) {
                            const cellDate = parsedDatesCache[dataIndex]?.[colIndex];
                            const filterStartDate = dateFilters.start ? new Date(dateFilters.start) : null;
                            const filterEndDate = dateFilters.end ? new Date(dateFilters.end) : null;

                            if (!cellDate) {
                                if (filterStartDate || filterEndDate) {
                                    pass = false;
                                }
                                break;
                            }

                            if ((filterStartDate && cellDate < filterStartDate) || (filterEndDate && cellDate > filterEndDate)) {
                                pass = false;
                            }
                        }
                        break;
                    case 'number':
                        const rangeFilters = filtersForColumn['range'];
                        if (rangeFilters) {
                            const [min, max] = rangeFilters;
                            const num = parseFloat(cleanedRowData[colIndex]?.replace(',', '.')) || 0;
                            if (num < min || num > max) {
                                pass = false;
                            }
                        }
                        break;
                    case 'text':
                        const textFilter = filtersForColumn['text'];
                        if (textFilter && !cleanedRowData[colIndex]?.toLowerCase().includes(textFilter.toLowerCase())) {
                            pass = false;
                        }
                        break;
                    case 'select':
                        const selectFilter = filtersForColumn['select'];
                        if (selectFilter && cleanedRowData[colIndex] !== selectFilter) {
                            pass = false;
                        }
                        break;
                }

                if (!pass) break;
            }
            return pass;
        });

        table.search('').columns().search('').draw();
        table.draw();
        $('#customf-filter-modal').hide();
    } catch (e) {
        console.error("Filtre uygulama hatası:", e);
    }
});
function isValidDate(dateStr) {
    if (dateStr instanceof Date) return true;
    const parsed = parseDate(dateStr);
    return parsed instanceof Date && !isNaN(parsed.getTime());
}

function parseDate(dateStr) {
    if (dateStr instanceof Date) return dateStr;
    if (!dateStr || typeof dateStr !== 'string' ) return null;

 
    const iso = new Date(dateStr);
    if (!isNaN(iso.getTime())) return iso;

 
    const turkishDateRegex = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/;
    const turkishDateTimeRegex = /^(\d{1,2})\.(\d{1,2})\.(\d{4})\s+(\d{1,2}):(\d{2})(:\d{2})?$/;
    let match;

    match = dateStr.match(turkishDateTimeRegex);
    if (match) {
        const year = parseInt(match[3]);
        const month = parseInt(match[2]) - 1;
        const day = parseInt(match[1]);
        const hour = parseInt(match[4]);
        const minute = parseInt(match[5]);
        const second = match[6] ? parseInt(match[6].substring(1)) : 0;
        return new Date(year, month, day, hour, minute, second);
    }
    match = dateStr.match(turkishDateRegex);
    if (match) {
        const year = parseInt(match[3]);
        const month = parseInt(match[2]) - 1;
        const day = parseInt(match[1]);
        return new Date(year, month, day);
    }

    return null; 
}

function cacheColumnDataAndTypes(tableId) {
    const table = $(`#${tableId}`).DataTable();
    const allData = table.rows().data().toArray();
    const columnsCount = table.columns().header().toArray().length;

    columnTypesCache = {};
    parsedDatesCache = [];

    const sampleDataForTypeDetection = [];
    const step = Math.max(1, Math.floor(allData.length / Math.min(allData.length, 500)));
    for (let i = 0; i < allData.length && sampleDataForTypeDetection.length < 500; i += step) {
        sampleDataForTypeDetection.push(allData[i]);
    }

    for (let i = 0; i < columnsCount; i++) {
        const colHeader = table.column(i).header();
        const colName = $(colHeader).text().trim();
        if (!colName || colName === "İşlemler") {
            columnTypesCache[i] = 'ignored';
            continue;
        }

        const values = sampleDataForTypeDetection.map(row => {
            const cell = row[i];
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = cell;
            return (tempDiv.textContent || tempDiv.innerText || "").trim();
        }).filter(v => v);

        if (values.length === 0) {
            columnTypesCache[i] = 'text';
            continue;
        }

        const dateCount = values.filter(v => isValidDate(v)).length;
        const numberCount = values.filter(v => !isNaN(parseFloat(v.replace(',', '.')))).length;

        if (dateCount / values.length > 0.7) {
            columnTypesCache[i] = 'date';
        } else if (numberCount / values.length > 0.7) {
            columnTypesCache[i] = 'number';
        } else {
            columnTypesCache[i] = 'text';
        }
    }

    allData.forEach((row, rowIndex) => {
        parsedDatesCache[rowIndex] = {};
        for (let colIndex = 0; colIndex < columnsCount; colIndex++) {
            if (columnTypesCache[colIndex] === 'date') {
                const cell = row[colIndex];
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = cell;
                const cellText = (tempDiv.textContent || tempDiv.innerText || "").trim();
                parsedDatesCache[rowIndex][colIndex] = parseDate(cellText);
            }
        }
    });

 
}

document.addEventListener('DOMContentLoaded', function () {
    const modal = document.getElementById('customf-filter-modal');
    const closeBtn = document.querySelector('.customf-close');
    window.onclick = function (event) {
        if (event.target === modal) modal.style.display = 'none';
    };
    closeBtn.onclick = function () {
        modal.style.display = 'none';
    };
});
        
