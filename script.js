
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
        if (!colName || colName === "Ýþlemler") return; // "Ýþlemler" sütununu veya boþ isimli sütunlarý atla

        const values = allData.map(row => row[index]);

        // Her zaman HTML etiketlerinden arýndýrýlmýþ metinleri alalým
        const cleanedTexts = values
            .filter(v => v !== null && v !== undefined && v.toString().trim() !== "")
            .map(v => {
                // Eðer v bir Date nesnesi ise (ki DataTables ham veri deðil HTML döndürürse nadirdir),
                // datetime-local formatýna dönüþtür. Bu genellikle parseDate fonksiyonunda ele alýnýr.
                // Ancak burada da bir güvenlik kontrolü olarak kalabilir.
                if (v instanceof Date) {
                    const year = v.getFullYear();
                    const month = String(v.getMonth() + 1).padStart(2, '0');
                    const day = String(v.getDate()).padStart(2, '0');
                    const hours = String(v.getHours()).padStart(2, '0');
                    const minutes = String(v.getMinutes()).padStart(2, '0');
                    return `${year}-${month}-${day}T${hours}:${minutes}`;
                }
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = v;
                return tempDiv.textContent || tempDiv.innerText || "";
            });

        // Kontrolleri temizlenmiþ metinler üzerinde yapalým
        const isDateColumn = cleanedTexts.every(v => isValidDate(v));
        const isNumberColumn = cleanedTexts.every(v => !isNaN(parseFloat(v.toString().replace(',', '.'))));
        const prev = previousValues[index] || {};

        formHtml += `<div class="customf-input-group"><label>${colName}</label>`;

        // **ÖNEMLÝ:** Tarih kontrolünü en baþta yapýyoruz
        if (isDateColumn) {
            // Tarih verisi algýlandýysa, her zaman datetime-local inputlarýný kullan
            const startVal = (prev['date-start'] && prev['date-start'][0]) || '';
            const endVal = (prev['date-end'] && prev['date-end'][0]) || '';
            formHtml += `<div class="customf-inline-inputs">`;
            formHtml += `<input type="datetime-local" class="filter-input" data-type="date-start" data-index="${index}" value="${startVal}">`;
            formHtml += `<input type="datetime-local" class="filter-input" data-type="date-end" data-index="${index}" value="${endVal}">`;
            formHtml += `</div>`;
        }
        // Sayý kontrolünü ikinci olarak yapýyoruz
        else if (isNumberColumn) {
            const min = (prev['range'] && prev['range'][0]) || '';
            const max = (prev['range'] && prev['range'][1]) || '';
            formHtml += `<div class="customf-inline-inputs">`;
            formHtml += `<input type="number" class="filter-input" data-type="range" data-index="${index}" placeholder="Min" value="${min}">`;
            formHtml += `<input type="number" class="filter-input" data-type="range" data-index="${index}" placeholder="Max" value="${max}">`;
            formHtml += `</div>`;
        }
        // Diðer durumlar (metin veya sýnýrlý sayýda benzersiz deðer)
        else {
            const uniqueValues = [...new Set(cleanedTexts)]; // Temizlenmiþ ve benzersiz metinler

            // Eðer benzersiz deðer sayýsý 0'dan büyük ve 10'a eþit veya küçükse select kutusu yap
            if (uniqueValues.length > 0 && uniqueValues.length <= 10) {
                formHtml += `<select class="filter-input" data-type="select" data-index="${index}">`;
                formHtml += `<option value="">Tümü</option>`; // "Tümü" seçeneðini ekle
                uniqueValues.forEach(val => {
                    const selected = prev['select'] === val ? 'selected' : '';
                    formHtml += `<option value="${val}" ${selected}>${val}</option>`;
                });
                formHtml += `</select>`;
            } else {
                // Aksi takdirde, metin inputu kullan
                const val = prev['text'] || '';
                formHtml += `<input type="text" class="filter-input" data-type="text" data-index="${index}" placeholder="Metin giriniz" value="${val}">`;
            }
        }

        formHtml += `</div>`;
    });

    // Hiç sütun seçilmemiþse boþ yer tutucu göster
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

    // 1. Filtre deðerlerini topla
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

    // 2. Eski filtreleri temizle
    $.fn.dataTable.ext.search = [];

    // 3. Yeni filtre fonksiyonunu ekle (TÜM SAYFALAR ÝÇÝN)
    $.fn.dataTable.ext.search.push(function (settings, data, dataIndex) {
        // Tüm satýr verilerine eriþ (sayfalamadan baðýmsýz)
        const rowData = table.row(dataIndex).data();
        let pass = true;

        $('.filter-input').each(function () {
            const type = $(this).data('type');
            const index = parseInt($(this).data('index'));
            const value = $(this).val().trim();

            if (!value) return true; // Boþ filtreleri atla

            // Hücre verisini güvenli þekilde al
            const cell = rowData[index];
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = cell;
            const cellText = (tempDiv.textContent || tempDiv.innerText || "").trim();

            // Filtreleme mantýðý
            switch (type) {
                case 'select':
                    if (cellText !== value) pass = false;
                    break;

                case 'text':
                    if (!cellText.toLowerCase().includes(value.toLowerCase())) pass = false;
                    break;

                case 'range':
                    const inputs = $(`input[data-type="range"][data-index="${index}"]`);
                    const min = parseFloat(inputs.eq(0).val().replace(',', '.')) || -Infinity;
                    const max = parseFloat(inputs.eq(1).val().replace(',', '.')) || Infinity;
                    const num = parseFloat(cellText.replace(',', '.')) || 0;
                    if (num < min || num > max) pass = false;
                    break;

                case 'date-start':
                case 'date-end':
                    const startVal = $(`input[data-type="date-start"][data-index="${index}"]`).val();
                    const endVal = $(`input[data-type="date-end"][data-index="${index}"]`).val();
                    const date = parseDate(cellText);
                    const startDate = startVal ? new Date(startVal) : null;
                    const endDate = endVal ? new Date(endVal) : null;

                    if (!date || (startDate && date < startDate) || (endDate && date > endDate)) {
                        pass = false;
                    }
                    break;
            }
        });

        return pass;
    });

    // 4. ÖNEMLÝ: search() ve draw() öncesi tüm sayfalarý taramasýný saðla
    table.search('').columns().search('').draw();

    // 5. Filtreyi uygula ve tüm veriyi yeniden çiz
    table.draw();

    // 6. Modalý kapat
    $('#customf-filter-modal').hide();
});

function isValidDate(dateStr) {
    if (dateStr instanceof Date) return true;
            const parsed = parseDate(dateStr);
            return parsed instanceof Date && !isNaN(parsed.getTime());
        }

function parseDate(dateStr) {
    if (dateStr instanceof Date) return dateStr; 
    if (!dateStr || typeof dateStr !== 'string') return null;

    // Türkçe tarih formatlarý
    const turkishDateRegex = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/; 
    const turkishDateTimeRegex = /^(\d{1,2})\.(\d{1,2})\.(\d{4})\s+(\d{1,2}):(\d{2})(:\d{2})?$/;

    let match;

    // GG.AA.YYYY HH:mm:ss formatý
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

    // GG.AA.YYYY formatý
    match = dateStr.match(turkishDateRegex);
    if (match) {
        const year = parseInt(match[3]);
        const month = parseInt(match[2]) - 1; 
        const day = parseInt(match[1]);
        return new Date(year, month, day);
    }

    // ISO formatý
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
        