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
                                populateColumnSelector("example1");
                                generateCustomfFilterForm("example1");
                                $('#customf-filter-modal').show();
                                activateSelect2();
                        }
                    }
                ],
                dom: 'Bfrtip'
            });
            cacheColumnDataAndTypes("example1");
            stampCanonicalValues("example1");
        });

                  function stripHtml(x){
  const html = String(x ?? '');

  const spaced = html.replace(/>(\s*)</g, '><')  
                     .replace(/></g, '>\u2009<');
  const div = document.createElement('div');
  div.innerHTML = spaced;
  return (div.textContent || '')
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
        function escapeRegex(s){
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
        function cellToText(cell) {
    if (cell == null) return '';

   
    if (cell instanceof Date && !isNaN(cell)) return cell.toISOString();


    if (typeof cell === 'object') {
        if ('value' in cell) return cellToText(cell.value);
        if ('text'  in cell) return cellToText(cell.text);
        if ('name'  in cell) return cellToText(cell.name);
        if ('title' in cell) return cellToText(cell.title);
        if ('html'  in cell) return stripHtml(cell.html);
        return stripHtml(cell);
    }


    return stripHtml(cell);
}
function normTR(s){
  if(s==null) return '';
  let t=s.toString().normalize('NFKD').replace(/[\u0300-\u036f]/g,'');
  t=t.replace(/İ/g,'I').replace(/ı/g,'i');
  return t.toLocaleLowerCase('tr');
}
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
                 console.log("[DEBUG] Tarih Input Değerleri:",
                      "Sütun:", colName,
                      "Start:", startVal,
                      "End:", endVal
                  );
                 } else if (columnType === 'number') {
                     const min = (prev['range'] && !isNaN(prev['range'][0])) ? prev['range'][0] : '';
                     const max = (prev['range'] && !isNaN(prev['range'][1])) ? prev['range'][1] : '';
                     formHtml += `<div class="customf-inline-inputs">`;
                     formHtml += `<input type="number" class="filter-input" data-type="range" data-index="${index}" placeholder="Min" value="${min}">`;
                     formHtml += `<input type="number" class="filter-input" data-type="range" data-index="${index}" placeholder="Max" value="${max}">`;
                     formHtml += `</div>`;
                 } else {
                     const allDataForColumn = table.column(index).data().toArray();
                    const sampleForSelect = allDataForColumn.slice(0, 50).map(cellToText);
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
        console.log("[DEBUG] Uygulanan Filtreler:", previousFilterValues);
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
cleanedRowData[idx] = cellToText(cell);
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
                                                       
                        if (dataIndex < 3) {
                            console.log("[DEBUG] Filtre Tarih Aralığı (" + dataIndex + ". satır):",
                                "Start:", filterStartDate,
                                "End:", filterEndDate,
                                "Hücre Tarihi:", cellDate
                            );
                             
                        }

                            if (!cellDate) {
                                if (filterStartDate || filterEndDate) {
                                    pass = false;
                                }
                                break;
                            }

                            if (filterStartDate && cellDate) {
                                const cellTime = cellDate.getTime();
                                const startTime = filterStartDate.getTime();
                                if (cellTime < startTime) pass = false;
                            }

                            if (filterEndDate && cellDate && pass) {
                                const cellTime = cellDate.getTime();
                                const endTime = filterEndDate.getTime();
                                if (cellTime > endTime) pass = false;
                            }
                           console.log("[DEBUG] Applied Date Filter Summary:", {
    start: filterStartDate,
    end: filterEndDate,
    totalRows: table.rows().count(),
    matchedRows: table.rows({ filter: 'applied' }).count()
});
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
                                if (textFilter && !normTR(cleanedRowData[colIndex]).includes(normTR(textFilter))) {
    pass = false;
}
                        break;
                                                   case 'select': {
  const selectFilter = filtersForColumn['select'];
  if (selectFilter) {
    const api = new $.fn.dataTable.Api(settings);
    const node = api.cell(dataIndex, colIndex).node();

    const filterVal = canon(selectFilter);

    let cellVal = node ? (node.getAttribute('data-canon') || '') : '';
    if (!cellVal) cellVal = canon(cleanedRowData[colIndex]);

    const phrase = escapeRegExp(filterVal);

          cellVal = cellVal

.replace(new RegExp(`(?:${phrase})(?:\\s*${phrase})+`, 'g'), filterVal)
.replace(/\s+/g, ' ')
.trim();

    if (cellVal !== filterVal) {
      const token = new RegExp(`(^|\\s)${phrase}(\\s|$)`);
      if (!token.test(cellVal)) pass = false;
    }
              console.log(`[SELECT DEBUG] Kolon: ${colIndex}`, {
  orijinalHücre: cleanedRowData[colIndex],
  temizlenmişHücre: cellVal,
  seçilenFiltre: selectFilter,
  normalizeFiltre: filterVal,

});
  }
  break;
}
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
                        
                   console.log("[DEBUG] Filter applied. Remaining rows:",
    $('#example1').DataTable().rows({ filter: 'applied' }).count()
);

});
        function isValidDate(val) {

    if (val instanceof Date && !isNaN(val)) return true;

    
    if (val == null || val === '') return false;

 
    if (typeof val !== 'string') val = cellToText(val);


    if (/^\d{4}-\d{2}-\d{2}([T\s].*)?$/.test(val)) {
        return !isNaN(new Date(val));
    }


    const aspMatch = String(val).match(/\/Date\((\d+)\)\//);
    if (aspMatch) {
        return !isNaN(new Date(parseInt(aspMatch[1], 10)));
    }

  
    const trPatterns = [
        /^(\d{1,2})\.(\d{1,2})\.(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})$/,
        /^(\d{1,2})\.(\d{1,2})\.(\d{4})\s+(\d{1,2}):(\d{2})$/,
        /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/
    ];
    for (const pattern of trPatterns) {
        if (pattern.test(val)) return true;
    }

    return false;
}

               function parseDate(val) {
    if (val instanceof Date && !isNaN(val)) return val;
    if (val == null) return null;
    if (typeof val !== 'string') val = cellToText(val);
    if (!val) return null;

    
    if (/^\d{4}-\d{2}-\d{2}([T\s].*)?$/.test(val)) {
        const d = new Date(val);
        return isNaN(d) ? null : d;
    }


    const aspMatch = val.match(/\/Date\((\d+)\)\//);
    if (aspMatch) return new Date(parseInt(aspMatch[1], 10));

 
    const trFormats = [
        { regex: /^(\d{1,2})\.(\d{1,2})\.(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})$/, fn: m => new Date(+m[3], +m[2]-1, +m[1], +m[4], +m[5], +m[6]) },
        { regex: /^(\d{1,2})\.(\d{1,2})\.(\d{4})\s+(\d{1,2}):(\d{2})$/,          fn: m => new Date(+m[3], +m[2]-1, +m[1], +m[4], +m[5]) },
        { regex: /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/,                              fn: m => new Date(+m[3], +m[2]-1, +m[1]) }
    ];
    for (const { regex, fn } of trFormats) {
        const match = val.match(regex);
        if (match) {
            const d = fn(match);
            return isNaN(d) ? null : d;
        }
    }

    return null;
}


                function cacheColumnDataAndTypes(tableId) {
    const table = $(`#${tableId}`).DataTable();

   
    columnTypesCache = {};
    parsedDatesCache = [];

    const colCount = table.columns().header().toArray().length;

    
    table.columns().every(function (i) {
        const name = $(this.header()).text().trim().toLowerCase();
        if (name.includes('tarih') || name.includes('date')) {
            columnTypesCache[i] = 'date';
        }
    });


    for (let i = 0; i < colCount; i++) {
        if (columnTypesCache[i]) continue;

     
        let hasDataOrderDate = false;
        $(table.column(i).nodes()).each(function () {
            const $td = $(this);
      
            let v = $td.attr('data-order') || $td.data('order');
      
            if (!v) v = $td.find('[data-order]').attr('data-order');
            if (v && isValidDate(v)) { hasDataOrderDate = true; return false; }
        });
        if (hasDataOrderDate) { columnTypesCache[i] = 'date'; continue; }


        const isVisible = table.column(i).visible();
        const sample = table.column(i).data().toArray()
            .slice(0, 100)
            .map(cellToText);
        const looksIso = sample.length &&
            sample.every(v => !v || /^\d{4}-\d{2}-\d{2}([T\s].*)?$/.test(v));
        if (!isVisible && looksIso) {
            columnTypesCache[i] = 'date';
        }
    }


    for (let i = 0; i < colCount; i++) {
        if (columnTypesCache[i]) continue;

        let dateCount = 0, numberCount = 0, total = 0;
        const uniq = new Set();

        table.column(i).data().each(function (cell) {
            const txt = cellToText(cell);
            if (!txt) return;
            total++;
            uniq.add(txt);
            if (isValidDate(txt)) dateCount++;
            else if (!isNaN(parseFloat(txt.replace(',', '.')))) numberCount++;
        });

        if (dateCount > total * 0.6) columnTypesCache[i] = 'date';
        else if (numberCount > total * 0.75) columnTypesCache[i] = 'number';
        else if (uniq.size > 0 && uniq.size <= 10) columnTypesCache[i] = 'select';
        else columnTypesCache[i] = 'text';
    }

 
    const rows = table.rows({ order: 'applied', search: 'applied' }).indexes();
    rows.each(function (rowIdx) {
        parsedDatesCache[rowIdx] = {};
        for (let i = 0; i < colCount; i++) {
            if (columnTypesCache[i] !== 'date') continue;

         
            const cellNode = table.cell(rowIdx, i).node();
            const $td = $(cellNode);

       
            let rawOrder = $td.attr('data-order') || $td.data('order');
            if (!rawOrder) rawOrder = $td.find('[data-order]').attr('data-order');

            let d = null;
            if (rawOrder) {
                d = parseDate(rawOrder);
            }
        
            if (!d) {
                const txt = cellToText(table.cell(rowIdx, i).data());
                d = parseDate(txt);
            }

            parsedDatesCache[rowIdx][i] = d || null;
        }
    });

           console.log("[DEBUG] Column Types:", columnTypesCache);
           console.log("[DEBUG] parsedDatesCache Sample:", parsedDatesCache.slice(0, 5));

}

 function escapeRegExp(s){ 
             return (s||'').toString().replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); 
         }
         $('#example1').on('draw.dt', function(){
   stampCanonicalValues("example1");
 });

 function canon(s){
   let t = cellToText(s ?? '');
   t = t.normalize('NFKD').replace(/[\u0300-\u036f]/g,''); 
   t = normTR(t);
   t = t.replace(/[^a-z0-9]+/gi,' ').replace(/\s+/g,' ').trim();
   return t;
 }
 function stampCanonicalValues(tableId){
   const api = $('#'+tableId).DataTable();
   const rows = api.rows({ search: 'none' }).indexes();
   const colCount = api.columns().header().toArray().length;

   rows.each(function (rowIdx){
     for(let c=0;c<colCount;c++){
       const node = api.cell(rowIdx, c).node();
       if(!node) continue;
  
       if(!node.hasAttribute('data-canon')){
         const raw = api.cell(rowIdx, c).data();
         node.setAttribute('data-canon', canon(raw));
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




