
        let previousFilterValues = {};
        let selectedColumns = [];
        $(document).ready(function () {
            const table = $('#example1').DataTable({
                responsive: true,
                autoWidth: false,
                lengthChange: true,
                order: [],
                language: {
                    url: "//cdn.datatables.net/plug-ins/1.13.6/i18n/tr.json"
                },
                lengthMenu: [[50, 100, 200, 500, -1], [50, 100, 200, 500, "Tümü"]],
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
        });

        function activateSelect2() {
            
            if ($('#columnSelector').data('select2')) {
                $('#columnSelector').select2('destroy');
            }

           
            if ($('#columnSelector option[value="select-all-option"]').length === 0) {
                $('#columnSelector').prepend('<option value="select-all-option">Tümünü Seç</option>');
            }

            $('#columnSelector').select2({
                placeholder: "Filtrelenecek sütunlarý seçin...",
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
                        // Þu anda seçili olan seçeneklerin sayýsýný al (null kontrolü ile)
                        const currentSelectedCount = $('#columnSelector').val() ? $('#columnSelector').val().length : 0;

                        // Eðer tüm seçenekler seçiliyse, özel bir mesaj göster
                        if (currentSelectedCount === totalSelectableOptions) {
                             return `Tümü Seçili (${totalSelectableOptions})`;
                        }
                        // Aksi takdirde, seçilenlerin sayýsýný göster
                        return `(${currentSelectedCount}/${totalSelectableOptions}) Sütun Seçili`;
                    }
                    // Diðer seçenekleri varsayýlan olarak render et
                    return data.text;
                }
            });

            // Select2 dropdown içindeki "Tümünü Seç" seçeneði týklandýðýnda
            $('#columnSelector').on('select2:select', function (e) {
                const selectedId = e.params.data.id;
                if (selectedId === 'select-all-option') {
                    const $selector = $(this);
                    // "Tümünü Seç" hariç tüm seçeneklerin deðerlerini al
                    const allOptions = $selector.find('option').not('[value="select-all-option"]').map(function () {
                        return $(this).val();
                    }).get();

                    // Tüm sütunlarý seçili hale getir
                    $selector.val(allOptions).trigger('change');
                    // Select2 dropdown'ýný kapat
                    $selector.select2('close');
                }
            });

            // Select2 dropdown içindeki bir seçeneðin seçimi kaldýrýldýðýnda (unselect)
            $('#columnSelector').on('select2:unselect', function (e) {
                const unselectedId = e.params.data.id;
                if (unselectedId === 'select-all-option') {
                    // Eðer "Tümünü Seç" seçimi kaldýrýlýrsa, tüm seçimleri kaldýr
                    // Bu durumda, sadece "Tümünü Seç" seçeneðini deðil, tüm sütunlarýn seçimini de kaldýrmak isteyebiliriz.
                    // Eðer sadece "Tümünü Seç"in kaldýrýlmasýný istiyorsanýz, bu kýsmý deðiþtirebilirsiniz.
                    $(this).val(null).trigger('change'); // Tüm seçimleri kaldýrýr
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
                if (colName && colName !== "Ýþlemler") {
                    const selectedAttr = selectedColumns.includes(index) ? 'selected' : '';
                    selector.append(`<option value="${index}" ${selectedAttr}>${colName}</option>`);
                }
            });

            selector.trigger('change.select2');
        }

        function generateCustomfFilterForm(tableId) {
            const table = $(`#${tableId}`).DataTable();
            const columns = table.columns().header().toArray();
            const allData = table.rows().data().toArray();

            const previousValues = previousFilterValues;
            const selectedIndexes = $('#columnSelector').val()?.map(Number) || [];
            let formHtml = "";

            selectedIndexes.forEach(index => {
                const col = columns[index];
                const colName = $(col).text().trim();
                if (!colName || colName === "Ýþlemler") return;

                const values = allData.map(row => row[index]);
                const isDate = values.every(v => isValidDate(v));
                const isNumber = values.every(v => !isNaN(parseFloat(v.toString().replace(',', '.'))));
                const prev = previousValues[index] || {};

                formHtml += `<div class="customf-input-group"><label>${colName}</label>`;

                const cleanedTexts = values
                    .filter(v => v && v.toString().trim() !== "")
                    .map(v => {
                        const tempDiv = document.createElement('div');
                        tempDiv.innerHTML = v;
                        return tempDiv.textContent || tempDiv.innerText || "";
                    });

                const uniqueValues = [...new Set(cleanedTexts)];

                if (uniqueValues.length > 0 && uniqueValues.length <= 10) {
                    formHtml += `<select class="filter-input" data-type="select" data-index="${index}">`;
                    formHtml += `<option value="">Tümü</option>`;
                    uniqueValues.forEach(val => {
                        const selected = prev['select'] === val ? 'selected' : '';
                        formHtml += `<option value="${val}" ${selected}>${val}</option>`;
                    });
                    formHtml += `</select>`;
                }
                else if (isDate) {
                    const startVal = (prev['date-start'] && prev['date-start'][0]) || '';
                    const endVal = (prev['date-end'] && prev['date-end'][0]) || '';
                    formHtml += `<div class="customf-inline-inputs">`;
                    formHtml += `<input type="datetime-local" class="filter-input" data-type="date-start" data-index="${index}" value="${startVal}">`;
                    formHtml += `<input type="datetime-local" class="filter-input" data-type="date-end" data-index="${index}" value="${endVal}">`;
                    formHtml += `</div>`;
                }
                else if (isNumber) {
                    const min = (prev['range'] && prev['range'][0]) || '';
                    const max = (prev['range'] && prev['range'][1]) || '';
                    formHtml += `<div class="customf-inline-inputs">`;
                    formHtml += `<input type="number" class="filter-input" data-type="range" data-index="${index}" placeholder="Min" value="${min}">`;
                    formHtml += `<input type="number" class="filter-input" data-type="range" data-index="${index}" placeholder="Max" value="${max}">`;
                    formHtml += `</div>`;
                }
                else {
                    const val = prev['text'] || '';
                    formHtml += `<input type="text" class="filter-input" data-type="text" data-index="${index}" placeholder="Metin giriniz" value="${val}">`;
                }

                formHtml += `</div>`;
            });

            if (selectedIndexes.length === 0) {
                formHtml = `
                    <div class="empty-placeholder">
                        <i class="fas fa-sliders-h"></i><br>
                        <b>Filtrelemek istediðiniz sütunlarý seçin.</b>
                        <div style="font-size:13px; margin-top: 6px;">Yukarýdaki listeden bir veya daha fazla sütun seçin.</div>
                    </div>
                `;
            }

            $('#customf-dynamic-filter-form').html(formHtml);
        }

        $('#customf-clear-filter').on('click', function () {
            $('#columnSelector').val(null).trigger('change');
            previousFilterValues = {};
            generateCustomfFilterForm("example1");
            $.fn.dataTable.ext.search = [];
            $('#example1').DataTable().draw();
        });

        $(document).on('change', '#columnSelector', function () {
            selectedColumns = $(this).val()?.map(Number) || [];
            generateCustomfFilterForm("example1");
        });

        $('#customf-apply-filter').on('click', function () {
            const table = $('#example1').DataTable();
            selectedColumns = $('#columnSelector').val()?.map(Number) || [];
            previousFilterValues = {};

            $('.filter-input').each(function () {
                const type = $(this).data('type');
                const index = $(this).data('index');
                if (!previousFilterValues[index]) previousFilterValues[index] = {};
                if (type === 'range' || type === 'date-start' || type === 'date-end') {
                    if (!previousFilterValues[index][type]) previousFilterValues[index][type] = [];
                    previousFilterValues[index][type].push($(this).val());
                } else {
                    previousFilterValues[index][type] = $(this).val();
                }
            });

            $.fn.dataTable.ext.search = [];

            $.fn.dataTable.ext.search.push(function (settings, data, dataIndex) {
                let pass = true;

                $('.filter-input').each(function () {
                    const type = $(this).data('type');
                    const index = parseInt($(this).data('index'));
                    const value = $(this).val().trim();
                    const cell = data[index];

                    if (!value) return;

                    const tempDiv = document.createElement('div');
                    tempDiv.innerHTML = cell;
                    const cellText = tempDiv.textContent || tempDiv.innerText || "";

                    if (type === 'select') {
                        if (cellText.trim() !== value) pass = false;
                    }
                    else if (type === 'text') {
                        if (!cellText.toLowerCase().includes(value.toLowerCase())) pass = false;
                    }
                    else if (type === 'range') {
                        const inputs = $(`input[data-type="range"][data-index="${index}"]`);
                        const min = parseFloat(inputs.eq(0).val().replace(',', '.')) || -Infinity;
                        const max = parseFloat(inputs.eq(1).val().replace(',', '.')) || Infinity;
                        const num = parseFloat(cellText.replace(',', '.')) || 0;
                        if (num < min || num > max) pass = false;
                    }
                    else if (type === 'date-start' || type === 'date-end') {
                        const startVal = $(`input[data-type="date-start"][data-index="${index}"]`).val();
                        const endVal = $(`input[data-type="date-end"][data-index="${index}"]`).val();
                        const date = parseDate(cellText);
                        const startDate = startVal ? new Date(startVal) : null;
                        const endDate = endVal ? new Date(endVal) : null;

                        if (!date || (startDate && date < startDate) || (endDate && date > endDate)) {
                            pass = false;
                        }
                    }
                });

                return pass;
            });

            table.draw();
            $('#customf-filter-modal').hide();
        });

        function isValidDate(dateStr) {
            const parsed = parseDate(dateStr);
            return parsed instanceof Date && !isNaN(parsed.getTime());
        }

        function parseDate(dateStr) {
            if (!dateStr || typeof dateStr !== 'string') return null;

            const turkishDateRegex = /^\d{1,2}\.\d{1,2}\.\d{4}$/;
            const turkishDateTimeRegex = /^\d{1,2}\.\d{1,2}\.\d{4}\s+\d{1,2}:\d{2}(:\d{2})?$/;

            if (turkishDateRegex.test(dateStr)) {
                const [day, month, year] = dateStr.split('.').map(Number);
                return new Date(year, month - 1, day);
            }

            if (turkishDateTimeRegex.test(dateStr)) {
                const [datePart, timePart] = dateStr.split(' ');
                const [day, month, year] = datePart.split('.').map(Number);
                const [hour, minute, second = 0] = timePart.split(':').map(Number);
                return new Date(year, month - 1, day, hour, minute, second);
            }

            const iso = new Date(dateStr);
            return isNaN(iso.getTime()) ? null : iso;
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
        