        let previousFilterValues = {};
        let selectedColumns = [];
        let columnTypesCache = {};
        let parsedDatesCache = [];
        let textCache = [];   
        let canonCache = []; 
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
                function extractDataOrder(html){
          const m = String(html || '').match(/data-order=["']([^"']+)["']/i);
          return m ? m[1] : null;
        }
                function buildTextAndCanonCaches(tableId){
          const api = $('#'+tableId).DataTable();
          const all = api.rows().data().toArray();
          const rowCount = all.length;
          const colCount = api.columns().header().toArray().length;

          textCache  = new Array(rowCount);
          canonCache = new Array(rowCount);

          for(let r=0; r<rowCount; r++){
            textCache[r]  = new Array(colCount);
            canonCache[r] = new Array(colCount);
            for(let c=0; c<colCount; c++){
            
              const txt = cellToText(all[r][c]);
              textCache[r][c]  = txt;
              canonCache[r][c] = canon(txt);
            }
          }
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
                            const sampleForSelect = allDataForColumn.slice(0, 200).map(cellToText);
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

                          $.fn.dataTable.ext.search = [];
        $.fn.dataTable.ext.search.push(function (settings, rowData, dataIndex) {
          for (const index in previousFilterValues) {
            if (!previousFilterValues.hasOwnProperty(index)) continue;

            const colIndex = parseInt(index, 10);
            const fset     = previousFilterValues[index];  
            const cellText  = textCache[dataIndex]?.[colIndex]  ?? '';
            const cellCanon = canonCache[dataIndex]?.[colIndex] ?? '';

            if (fset.date) {
              const start = fset.date.start ? new Date(fset.date.start) : null;
              const end   = fset.date.end   ? new Date(fset.date.end)   : null;
              const cellDate = parsedDatesCache[dataIndex]?.[colIndex] ?? null;
              if (!cellDate && (start || end)) return false;
              if (cellDate && start && cellDate.getTime() < start.getTime()) return false;
              if (cellDate && end   && cellDate.getTime() > end.getTime())   return false;
              continue;
            }

     
            if (fset.range) {
              const num = parseFloat(cellText.replace(',', '.')) || 0;
              if (num < fset.range[0] || num > fset.range[1]) return false;
              continue;
            }

       
            if ('select' in fset) {                   
              const sel = fset.select;
              if (sel) {
                const f = canon(sel);                   
                const p = escapeRegExp(f);
           
                let hay = cellCanon.replace(new RegExp(`(?:${p})(?:\\s*${p})+`, 'g'), f)
                                   .replace(/\s+/g, ' ')
                                   .trim();
           
                const token = new RegExp(`(^|\\s)${p}(\\s|$)`);
                if (!token.test(hay)) return false;
              }
              continue;
            }

  
            if (fset.text) {
              const f = canon(fset.text);
              if (!cellCanon.includes(f)) return false;
              continue;
            }
          }
          return true;
        });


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
  const allData = table.rows().data().toArray();
  const columnsCount = table.columns().header().toArray().length;

  columnTypesCache = {};
  parsedDatesCache = [];


  table.columns().every(function (index) {
    const colHeader = this.header();
    const colName = $(colHeader).text().trim().toLowerCase();
    if (colName.includes('tarih') || colName.includes('date')) {
      columnTypesCache[index] = 'date';
    }
  });


  for (let i = 0; i < columnsCount; i++) {
    if (columnTypesCache[i]) continue; 

    let hasDomOrderDate = false;


    $(table.column(i).nodes()).each(function () {

      let v = this.getAttribute('data-order') || $(this).data('order');


      if (!v) {
        const inner = this.querySelector('[data-order]');
        if (inner) v = inner.getAttribute('data-order') || $(inner).data('order');
      }

      if (v && isValidDate(v)) { 
        hasDomOrderDate = true;
        return false;
      }
    });

    if (hasDomOrderDate) {
      columnTypesCache[i] = 'date';
    }
  }



  const sampleSize = Math.min(300, allData.length);

  for (let colIndex = 0; colIndex < columnsCount; colIndex++) {
    if (columnTypesCache[colIndex]) continue;

    const uniqueValues = new Set();
    for (let rowIndex = 0; rowIndex < sampleSize; rowIndex++) {
      const cell = allData[rowIndex][colIndex];
      if (!cell) continue;
      const t = cellToText(cell);
      if (t) {
        uniqueValues.add(t);
        if (uniqueValues.size > 10) break;
      }
    }
    if (uniqueValues.size > 0 && uniqueValues.size <= 10) {
      columnTypesCache[colIndex] = 'select';
      continue;
    }

    let dateCount = 0, numberCount = 0, totalChecked = 0;
    for (let rowIndex = 0; rowIndex < sampleSize; rowIndex++) {
      const cell = allData[rowIndex][colIndex];
      if (!cell) continue;
      const txt = cellToText(cell);
      if (!txt) continue;

      totalChecked++;
      if (isValidDate(txt)) dateCount++;
      else if (!isNaN(parseFloat(txt.replace(',', '.')))) numberCount++;
    }

    if (totalChecked > 0) {
      columnTypesCache[colIndex] =
        (dateCount / totalChecked > 0.6) ? 'date' :
        (numberCount / totalChecked > 0.75) ? 'number' : 'text';
    } else {
      columnTypesCache[colIndex] = 'text';
    }
  }


  for (let rowIndex = 0; rowIndex < allData.length; rowIndex++) {
    parsedDatesCache[rowIndex] = {};
    const row = allData[rowIndex];

    for (let colIndex = 0; colIndex < columnsCount; colIndex++) {
      if (columnTypesCache[colIndex] !== 'date') continue;

      const cell = row[colIndex];
      let d = null;

  
      let rawOrder = getOrderFromDom(table, rowIndex, colIndex);
      if (rawOrder && isValidDate(rawOrder)) d = parseDate(String(rawOrder));


      if (!d && typeof cell === 'object' && cell) {
        const ortho = cell.sort ?? cell.order ?? cell.value ?? null;
        if (ortho && isValidDate(ortho)) d = parseDate(String(ortho));
      }


      if (!d) {
        const txt = cellToText(cell);
        d = parseDate(txt);
      }
      parsedDatesCache[rowIndex][colIndex] = d || null;
    }
  }

  buildTextAndCanonCaches(tableId);

  console.log("[DEBUG] Column Types:", columnTypesCache);
  console.log("[DEBUG] parsedDatesCache Sample:", parsedDatesCache.slice(0, 5));
}

         function escapeRegExp(s){
                     return (s||'').toString().replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
                 }


         function canon(s){
           let t = cellToText(s ?? '');
           t = t.normalize('NFKD').replace(/[\u0300-\u036f]/g,'');
           t = normTR(t);
           t = t.replace(/[^a-z0-9]+/gi,' ').replace(/\s+/g,' ').trim();
           return t;
         }
                 function getOrderFromDom(table, r, c) {
  const node = table.cell(r, c).node();
  if (!node) return null;

  let v = node.getAttribute('data-order') || $(node).data('order');
  if (!v) {
    const inner = node.querySelector('[data-order]');
    if (inner) v = inner.getAttribute('data-order') || $(inner).data('order');
  }
  return v ?? null;
}
               $('#example1').on('draw.dt', function () {
  buildTextAndCanonCaches('example1');
});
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






