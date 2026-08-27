if (typeof django_datatables === 'undefined') {
    var django_datatables = function () {
        var setup = {};
        var DataTables = {};
        var init_callbacks = {};

        function qs(sel, ctx) {
            if (!sel) return null;
            if (typeof sel !== 'string') return sel;
            return (ctx || document).querySelector(sel);
        }

        function qsa(sel, ctx) {
            if (!sel) return [];
            if (typeof sel !== 'string') {
                if (sel.length !== undefined && !sel.nodeType) {
                    return Array.prototype.slice.call(sel);
                }
                return sel ? [sel] : [];
            }
            return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
        }

        function closest(el, sel) {
            return el && el.closest ? el.closest(sel) : null;
        }

        function on(el, ev, fn, selector) {
            if (typeof el === 'string') el = qs(el);
            if (!el) return;
            if (selector) {
                el.addEventListener(ev, function (e) {
                    var node = e.target && e.target.nodeType === 1 ? e.target : e.target.parentElement;
                    var target = node && node.closest ? node.closest(selector) : null;
                    if (target && el.contains(target)) {
                        fn.call(target, e);
                    }
                });
            } else {
                el.addEventListener(ev, fn);
            }
        }

        function addClass(el, cls) {
            if (!el || !cls) return;
            String(cls).split(/\s+/).forEach(function (c) {
                if (c) el.classList.add(c);
            });
        }

        function removeClass(el, cls) {
            if (!el || !cls) return;
            String(cls).split(/\s+/).forEach(function (c) {
                if (c) el.classList.remove(c);
            });
        }

        function toggleClass(el, cls) {
            if (!el || !cls) return;
            String(cls).split(/\s+/).forEach(function (c) {
                if (c) el.classList.toggle(c);
            });
        }

        function hasClass(el, cls) {
            return !!(el && cls && el.classList.contains(cls));
        }

        function ready(fn) {
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', fn);
            } else {
                fn();
            }
        }

        function serializeForm(form) {
            if (!form) return '';
            return new URLSearchParams(new FormData(form)).toString();
        }

        function wrapApi(dt) {
            if (dt && typeof dt.api !== 'function') {
                dt.api = function () {
                    return dt;
                };
            }
            return dt;
        }

        function layoutFromDom(dom) {
            var letters = String(dom || '').replace(/[^a-z]/gi, '');
            var layout = {
                topStart: null,
                topEnd: null,
                bottomStart: null,
                bottomEnd: null
            };
            if (letters.indexOf('l') !== -1) layout.topStart = 'pageLength';
            if (letters.indexOf('f') !== -1) layout.topEnd = 'search';
            if (letters.indexOf('i') !== -1) layout.bottomStart = 'info';
            if (letters.indexOf('p') !== -1) layout.bottomEnd = 'paging';
            return layout;
        }

        function elementOf(obj) {
            if (!obj) return null;
            if (obj.nodeType) return obj;
            if (obj.get && typeof obj.get === 'function') {
                var fromGet = obj.get(0);
                if (fromGet && fromGet.nodeType) return fromGet;
            }
            if (obj[0] && obj[0].nodeType) return obj[0];
            return obj;
        }

        function selectedOptionText(select) {
            if (!select || select.selectedIndex < 0) return '';
            var option = select.options[select.selectedIndex];
            return option ? option.text : '';
        }

        function toggleCollapse(target, show) {
            if (typeof target === 'string') target = qs(target);
            if (!target) return;
            var showing;
            if (target.classList.contains('collapse')) {
                if (typeof show === 'boolean') {
                    target.classList.toggle('show', show);
                    showing = show;
                } else {
                    showing = target.classList.toggle('show');
                }
            } else {
                if (typeof show === 'boolean') {
                    target.style.display = show ? '' : 'none';
                    showing = show;
                } else {
                    showing = target.style.display === 'none';
                    target.style.display = showing ? '' : 'none';
                }
            }
            if (target.id) {
                qsa('[data-target="#' + target.id + '"], [href="#' + target.id + '"]').forEach(function (el) {
                    el.classList.toggle('collapsed', !showing);
                });
            }
        }

        function sortable(container) {
            if (typeof container === 'string') container = qs(container);
            if (!container) return;
            var dragging = null;
            Array.prototype.forEach.call(container.children, function (child) {
                child.setAttribute('draggable', 'true');
                child.addEventListener('dragstart', function (e) {
                    dragging = child;
                    child.classList.add('dt-sortable-dragging');
                    if (e.dataTransfer) {
                        e.dataTransfer.effectAllowed = 'move';
                    }
                });
                child.addEventListener('dragend', function () {
                    child.classList.remove('dt-sortable-dragging');
                    dragging = null;
                });
                child.addEventListener('dragover', function (e) {
                    e.preventDefault();
                    if (!dragging || dragging === child) return;
                    var rect = child.getBoundingClientRect();
                    var after = (e.clientY - rect.top) > (rect.height / 2);
                    container.insertBefore(dragging, after ? child.nextSibling : child);
                });
            });
        }

        function on_table_init(table_id, callback) {
            if (DataTables[table_id] && DataTables[table_id].table) {
                callback(DataTables[table_id]);
            } else {
                if (!init_callbacks[table_id]) init_callbacks[table_id] = [];
                init_callbacks[table_id].push(callback);
            }
        }

        function deselect(table_id, items){
            django_datatables.DataTables[table_id].selected = django_datatables.DataTables[table_id].selected.filter(function(v){
                return items.indexOf(v) == -1;
            })
        }

        function select(table_id, items){
            for (var i =0;i<items.length; i++){
                if (django_datatables.DataTables[table_id].selected.indexOf(items[i]) === -1){
                    django_datatables.DataTables[table_id].selected.push(items[i])
                }
            }
        }

        function select_item(button) {
            var tableEl = closest(button, 'table');
            var table_id = tableEl ? tableEl.id : undefined;
            var id = parseInt(button.name);
            if (button.checked){
                select(table_id, [id])
            } else {
                deselect(table_id, [id])
            }
            django_datatables.DataTables[table_id].proc_filters();
            django_datatables.DataTables[table_id].exec_filter('refresh')
        }

        function column_select(button) {
            var tableEl = closest(button, 'table');
            var table_id = tableEl ? tableEl.id : undefined;
            if(table_id === undefined) {
                var wrapper = closest(button, '.dataTables_wrapper, .dt-container');
                var table = wrapper && wrapper.querySelector('.dataTables_scrollBody table.display, .dt-scroll-body table');
                table_id = table ? table.id : undefined;
            }

            var set_checked = button.getAttribute('data-command') !== 'clear';
            if (set_checked){
                select(table_id, django_datatables.DataTables[table_id].table.api().column(0, {"filter": "applied"}).data())
            } else {
                deselect(table_id, django_datatables.DataTables[table_id].table.api().column(0, {"filter": "applied"}).data())
            }
            django_datatables.DataTables[table_id].table.api().column(0, {"filter": "applied"}).nodes().each(function (node) {
                var input = node.querySelector('input');
                if (input) input.checked = set_checked;
            });
            django_datatables.DataTables[table_id].proc_filters();
            django_datatables.DataTables[table_id].exec_filter('refresh')
        }

        function b_r(button) {
            var command = button.getAttribute('data-command');
            var row = closest(button, 'tr');
            var tableEl = closest(button, 'table');
            var row_id = row ? row.id : undefined;
            var table_id = tableEl ? tableEl.id : undefined;
            if (command === undefined || command === null){
                command = 'column'
            }
            var column = DataTables[table_id].table.api().cell(closest(button, 'td')).index().column;
            DataTables[table_id].send_row(command, row_id, column);
        }

        function make_edit(span) {
            var tableEl = closest(span, 'table');
            var table_id = tableEl ? tableEl.id : undefined;
            var datatable = django_datatables.DataTables[table_id]
            var cell = closest(span, 'td');
            var cell_index = datatable.table.api().cell(cell).index();
            var options = datatable.initsetup.colOptions[cell_index.column].edit_options
            cell.innerHTML = datatable.initsetup.colOptions[cell_index.column].input_html
            var inp = cell.children[0]
            if (inp.nodeName == 'SELECT'){
                inp.value = datatable.table.api().row(cell_index.row).data()[cell_index.column][0]
                if (options !== null && options.select2){
                    inp.addEventListener('change', function (){
                        django_datatables.row_send(inp)
                    })
                }
            } else{
                inp.value = datatable.table.api().row(cell_index.row).data()[cell_index.column]
            }
            inp.focus();
        }

        function row_send(button) {
            var tableEl = closest(button, 'table');
            var row_id = closest(button, 'tr') ? closest(button, 'tr').id : undefined;
            var table_id = tableEl ? tableEl.id : undefined;
            var datatable = django_datatables.DataTables[table_id];
            var row_data = datatable.table.api().row('#' + row_id).data();
            var changed = [];
            var row = qs('#' + row_id)
            qsa('input, select', row).forEach(function (el) {
                var cell_index = datatable.table.api().cell(closest(el, 'td')).index();
                if (el.nodeName=='SELECT'){
                    if (row_data[cell_index.column][0] != el.value) {
                        changed.push(cell_index.column);
                        row_data[cell_index.column] = [el.value, selectedOptionText(el)];
                    }
                } else if (el.nodeName=='INPUT'){
                    if (row_data[cell_index.column] != el.value) {
                        changed.push(cell_index.column);
                        row_data[cell_index.column] = el.value;
                    }
                }
            });
            if (changed.length) {
                var data = {
                    'row': 'edit', 'row_data': JSON.stringify(row_data), 'row_no': row_id, 'table_id': table_id ,
                    'changed': changed
                };
                ajax_helpers.post_json({data: data});
            } else {
                django_datatables.DataTables[table_id].table.api().row('#' + row_id).invalidate();
            }
        }

        ajax_helpers.command_functions.delete_row = function (command) {
            DataTables[command.table_id].table.api().row('#' + command.row_no).remove()
            DataTables[command.table_id].table.api().draw(false)
        }

        ajax_helpers.command_functions.send_selected = function (command) {
            var ids = django_datatables.DataTables[command.table_id].selected;
            if (command.data === undefined) {
                data = {};
            } else {
                data = command.data;
            }
            data.column_data = JSON.stringify(ids);
            data.ajax_method = command.method;
            data.table_id = command.table_id;
            ajax_helpers.post_json({data: data});
        };

        ajax_helpers.command_functions.refresh_row = function(command){
            if (command.data === undefined){
                ajax_helpers.post_json({data: {row: 'refresh', row_no: command.row_no, table_id: command.table_id}});
            } else {
                DataTables[command.table_id].table.api().row('#' + command.row_no).data(command.data).invalidate()
            }
        }

        ajax_helpers.command_functions.send_column = function (command) {
            if (command.data === undefined) {
                command.data = {};
            }
            DataTables[command.table_id].send_column(command.method, command.column, command.data);
        };

        ajax_helpers.command_functions.reload_table = function(command){
            var pTable = DataTables[command.table_id];
            pTable.bind_xhr(function (json) {
                pTable.filters.forEach(function (filter) {
                    if (filter.filter_calcs != undefined) {
                        filter.filter_calcs.calcs = {};
                        filter.filter_calcs.count = 0;
                        filter.filter_calcs.sorted_keys = null;
                    }
                });
                if (json && json.data) {
                    for (var r = 0; r < json.data.length; r++) {
                        pTable.filters.forEach(function (filter) {
                            if (filter.filter_calcs != undefined) {
                                filter.filter_calcs.init_calcs(json.data[r]);
                            }
                        });
                    }
                }
                pTable.exec_filter('html')
            });
            pTable.table.api().ajax.reload(null, false);
        }

        ajax_helpers.command_functions.restore_datatable = function (command) {
            state = JSON.parse(command.state)
            state.time = new Date().getTime()
            state.state_id = command.state_id
            localStorage.setItem('DataTables_' + command.table_id + '_' + location.pathname, JSON.stringify(state));
        };

        var utilities = {

            numberWithCommas: function(x, decimal_places=0) {
                return x.toFixed(decimal_places).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
            },
        }

        var columnsearch = function (settings, data, dataIndex, row_data) {
            var tableId = settings.tableId || settings.sTableId;
            if (tableId in DataTables) {
                for (var f = 0; f < DataTables[tableId].filters.length; f++) {
                    if (!DataTables[tableId].filters[f].filter(row_data)) return false
                }
                return true
            }
            return true
        }
        if (window.DataTable && DataTable.ext && DataTable.ext.search) {
            DataTable.ext.search.push(columnsearch)
        }

        function init_setup(table_id) {
            if (typeof (setup[table_id]) === 'undefined')
                setup[table_id] = {}
        }

        function add_to_setup_list(table_id, setup_type, value) {
            init_setup(table_id)
            if (typeof (setup[table_id][setup_type]) === "undefined") {
                setup[table_id][setup_type] = []
            }
            setup[table_id][setup_type].push(value)
        }

        function add_to_setup(table_id, setup_key, value) {
            init_setup(table_id)
            if (typeof (setup[table_id].datatable_setup) === "undefined") {
                setup[table_id].datatable_setup = {}
            }
            setup[table_id].datatable_setup[setup_key] = value
        }

        function add_filter(table_id, filter) {
            add_to_setup_list(table_id, 'filters', filter)
        }

        function add_plugin(table_id, plugin) {
            add_to_setup_list(table_id, 'plugins', plugin)
        }

        function FilterCalcs(column_no) {
            this.column = column_no
            this.calcs = {}
            this.count = 0
            this.sorted_keys = null

            this.sort_keys = function* () {
                if (this.sorted_keys == null) {
                    this.sorted_keys = []
                    for (var i in this.calcs) {
                        this.sorted_keys.push(i)
                    }
                    this.sorted_keys.sort()
                }
                for (i = 0; i < this.sorted_keys.length; i++) {
                    yield this.sorted_keys[i]
                }
            }

            this.badge_string = function (key) {
                let result = this.calcs[key]
                if (result == undefined){
                    return '-'
                }
                else if (result[0] === result[1]) {
                    return result[0].toString()
                } else {
                    return result[0].toString() + ' / ' + result[1].toString()
                }
            }

            this.badge_colour = function (key) {
                if (this.calcs[key] == undefined){
                    return ['badge-secondary', 'badge-primary']
                }
                else if (this.calcs[key][0] > 0) {
                    return ['badge-primary', 'badge-secondary']
                } else {
                    return ['badge-secondary', 'badge-primary']
                }
            }

            this.get_key = function (row) {
                var value = row[this.column]
                if (value === "") value = 'null'
                return value
            }

            this.get_value = function (row) {
                return 1;
            }

            this.init_calcs = function (row) {
                var value = this.get_value(row)
                this.count += 1
                let key = this.get_key(row);
                if (!Array.isArray(key)) {
                    key = [key]
                }
                for (var k = 0; k < key.length; k++) {
                    if (key[k] in this.calcs) {
                        this.calcs[key[k]][1] += value
                    } else {
                        this.calcs[key[k]] = [0, value]
                    }
                }
            }

            this.clear_calcs = function () {
                for (var i in this.calcs) {
                    this.calcs[i][0] = 0
                }
            }

            this.add_calcs = function (row) {
                var value = this.get_value(row)
                var item = this.get_key(row)
                if (Array.isArray(item)) {
                    for (var i = 0; i < item.length; i++) {
                        this.calcs[item[i]][0] += value
                    }
                } else {
                    this.calcs[item][0] += value
                }
            }
        }

        function FilterBase(column_no, html_id, options) {
            this.column_no = column_no
            this.html_id = html_id
            this.options = options
            this.filter_data = [];
            this.filter_calcs = new django_datatables.FilterCalcs(this.column_no)
        }

        FilterBase.prototype.save_state = function (data) {
            try {
                data.columns[this.column_no][this.storage_key] = this.save_data()
            } catch (e) {
                console.log(e)
            }
        }

        FilterBase.prototype.this_fn = function (call_function, parameter) {
            var this_filter = this
            return function () {
                this_filter[call_function](parameter, this)
            }
        }

        FilterBase.prototype.restore_state = function (data) {
            try {
                var state_data = this.pTable.table.api().state.loaded().columns[this.column_no][this.storage_key]
            } catch (e) {
                console.log(e)
                return
            }
            if (typeof (state_data) !== 'undefined') {
                this.load_state(state_data)
            }

        }
        FilterBase.prototype.this_fn_parameter = function (call_function) {
            var this_filter = this
            return function (param) {
                return this_filter[call_function](param)
            }
        }

        FilterBase.prototype.init = function (table) {
            this.pTable = table;
        }

        FilterBase.prototype.refresh = function () {
        }

        FilterBase.prototype.set_status_class = function (status) {
            var element = qs("#" + this.html_id)
            switch (status) {
                case 'all':
                    removeClass(element, 'filter-none filter-active')
                    addClass(element, 'filter-all')
                    break;
                case 'none':
                    removeClass(element, 'filter-active filter-all')
                    addClass(element, 'filter-none')
                    break;
                default:
                    removeClass(element, 'filter-none filter-all')
                    addClass(element, 'filter-active')
            }
        }

        FilterBase.prototype.set_badge = function (badge, key) {
            var colours = this.filter_calcs.badge_colour(key)
            addClass(badge, colours[0])
            removeClass(badge, colours[1])
            badge.innerHTML = this.filter_calcs.badge_string(key)
        }


        function PivotFilter(column_no, html_id, options) {

            this.storage_key = 'pivot_filter'
            django_datatables.FilterBase.call(this, column_no, html_id, options)

            this.load_state = function (state_data) {
                qsa('.filtercheck', qs('#' + this.html_id)).forEach(function (el) {
                    el.checked = !!state_data[el.getAttribute('data-value')]
                })
            }

            this.save_data = function () {
                let pivot_data = {}
                qsa(".filtercheck", qs('#' + this.html_id)).forEach(function (el) {
                    pivot_data[el.getAttribute('data-value')] = el.checked
                })
                return pivot_data
            }

            this.filter = function (data) {
                var col_data = data[this.column_no]
                if (typeof (col_data) === 'number') col_data = col_data.toString();
                if (this.filter_data.indexOf(col_data) < 0) {
                    if (col_data == "" | col_data == null) {
                        if (this.filter_data.indexOf("null") < 0) return false
                    } else return false
                }
                return true
            }

            this.refresh = function () {
                var this_filter = this
                qsa(".badge", qs('#' + this.html_id)).forEach(function (el) {
                    this_filter.set_badge(el, decodeURI(el.getAttribute("data-value")))
                })
            }

            this.buildfilter = function (refresh) {
                this.filter_data = [];
                var checkboxes = qsa(".filtercheck:checked", qs('#' + this.html_id))
                for (var c = 0; c < checkboxes.length; c++) {
                    this.filter_data.push(decodeURI(checkboxes[c].getAttribute("data-value")))
                }
                if (this.filter_data.length === Object.keys(this.filter_calcs.calcs).length) {
                    status = 'all'
                } else if (this.filter_data.length === 0) {
                    status = 'none'
                } else {
                    status = ''
                }
                this.set_status_class(status)
                if (refresh) {
                    this.pTable.table.api().draw();
                }
            }

            this.html = function () {
                var htmldata = ''
                for (var k of this.filter_calcs.sort_keys()) {
                    htmldata += this.options.htmlcheckbox.replace(/%1/g, k).replace(/%6/g, encodeURI(k))
                }
                var context = qs('#' + this.html_id)
                var filterContent = qs('.filter-content', context)
                if (filterContent) filterContent.innerHTML = htmldata
                qsa(".filtercheck", context).forEach(function (el) {
                    el.addEventListener('change', this.this_fn('buildfilter', true))
                }.bind(this))
                qsa(".all-check", context).forEach(function (el) {
                    el.addEventListener('click', this.this_fn('checkall', true))
                }.bind(this))
                qsa(".none-check", context).forEach(function (el) {
                    el.addEventListener('click', this.this_fn('checkall', false))
                }.bind(this))
                this.restore_state()
                this.buildfilter(false)
            }

            this.checkall = function (checked) {
                qsa("#" + this.html_id + " .filtercheck").forEach(function (el) {
                    el.checked = checked
                })
                this.buildfilter(true)
            }

            this.clear = function () {
                this.checkall(true)
            }
        }

        PivotFilter.prototype = Object.create(FilterBase.prototype);

        var column_render = function (column, render_functions, tablesetup) {
            var rf = []
            for (var r = 0; r < render_functions.length; r++) {
                rf.push(new django_datatables.data_processing[render_functions[r].function](column, render_functions[r], tablesetup))
            }
            return function (data, type, row, meta) {
                data = rf[0].process(data, type, row, meta)
                for (r = 1; r < rf.length; r++) {
                    data = rf[r].process(data, type, row, meta)
                }
                return data
            }
        }

        var BaseProcessAjaxData = function (column, params, table) {
            this.column = column
            this.table_id = table.table_id
            if (table.initsetup.colOptions[column].field_array == true) {
                this.field_array = true
            }
            if (typeof params.column === 'string') {
                var column_index = params.column.split(':')
                params.column = table.find_column(column_index[0])
                if (column_index.length > 1) {
                    params.index = parseInt(column_index[1])
                }
            } else if  (params.column === undefined) {
                params.column = column
            }
            if (params.var != undefined) {
                if (Array.isArray(params.var)) {
                    this.reg_exp = []
                    for (var i = 0; i < params.var.length; i++) {
                        this.reg_exp.push(RegExp(params.var[i], 'g'))
                    }
                } else {
                    this.reg_exp = RegExp(params.var, 'g')
                }
            }
            if (params.null_value === undefined){
                this.null_value = ''
            }
            else{
                this.null_value = params.null_value
            }
            this.params = params
            if (table.initsetup.colOptions[this.column].lookup != undefined) {
                this.lookup = {}
                for (var lv = 0; lv < table.initsetup.colOptions[this.column].lookup.length; lv++) {
                    this.lookup[table.initsetup.colOptions[this.column].lookup[lv][0]] = table.initsetup.colOptions[this.column].lookup[lv][1]
                }
            }
        }

        BaseProcessAjaxData.prototype.determine_value = function (value) {
            if (this.field_array && value != null && this.params.index != undefined){
                return value[this.params.index]
            }
            return value
        }

        BaseProcessAjaxData.prototype.determine_html = function (value, current) {
            if (value == null) {
                return this.null_value;
            }
            if (this.params.gte != undefined && value >= this.params.gte){
                return this.params.alt_html
            }
            else if (this.params.eq != undefined && value == this.params.eq){
                return this.params.alt_html
            }
            if (this.params.html == undefined)
                return String(current)
            return this.params.html
        }

        BaseProcessAjaxData.prototype.process = function (column_data, type, row, meta) {
            if (Array.isArray(column_data) && !this.field_array) {
                var column_val = []
                for (var a = 0; a < column_data.length; a++) {
                    if (this.params.column === meta.col) {
                        column_val[a] = this.convert(column_data[a], row[this.params.column][a], meta, row)
                    } else {
                        column_val[a] = this.convert(column_data[a], row[this.params.column], meta, row)
                    }
                }
                return column_val.join(' ')
            } else {
                return this.convert(column_data, row[this.params.column], meta, row, type)
            }
        }

        var data_processing = {
            Row: function (column, params, table) {
                django_datatables.BaseProcessAjaxData.call(this, column, params, table)
                if (params.html === undefined) {
                    this.convert = function (current, value, meta, row) {
                        return current.replace(params.var, meta.settings.rowId(row))
                    }
                } else {
                    this.convert = function (current, value, meta, row) {
                        return params.html.replace(params.var, meta.setup.rowId(row))
                    }
                }
            },

            Base64Row: function (column, params, table) {
                django_datatables.BaseProcessAjaxData.call(this, column, params, table)
                if (params.html === undefined) {
                    this.convert = function (current, value, meta, row) {
                        return current.replace(params.var, meta.settings.rowId(row))
                    }
                } else {
                    this.convert = function (current, value, meta, row) {
                        return params.html.replace(params.var, btoa(JSON.stringify(row)).replace(/\//g, '_').replace(/\+/g, '_'))
                    }
                }
            },

            Replace: function (column, params, table) {
                django_datatables.BaseProcessAjaxData.call(this, column, params, table)
                if (Array.isArray(this.reg_exp) && table.initsetup.colOptions[column].field_array){
                    this.convert = function (current, value) {
                        var html = this.determine_html(value, current)
                        try {
                            for (var v = 0; v < this.reg_exp.length; v++) {
                                html = html.replace(this.reg_exp[v], this.determine_value(value[v]))
                            }
                            return html
                        } catch (e) {
                            return ''
                        }
                    }.bind(this)
                } else {
                    this.convert = function (current, value) {
                        var convert_value = this.determine_value(value)
                        return this.determine_html(convert_value, current).replace(this.reg_exp, convert_value)
                    }.bind(this)
                }
            },

            SelectedReplace: function (column, params, table) {
                django_datatables.BaseProcessAjaxData.call(this, column, params, table)
                if (this.params.not_selected === undefined){
                    this.params.not_selected = ''
                }
                this.convert = function (current, value) {
                    if (django_datatables.DataTables[this.table_id].selected.indexOf(value) != -1){
                        default_value = this.params.selected
                    } else {
                        default_value = this.params.not_selected
                    }
                    return current.replace(this.reg_exp, default_value)
                }.bind(this)
            },

            ReplaceLookup: function (column, params, table) {
                django_datatables.BaseProcessAjaxData.call(this, column, params, table)
                if (Array.isArray(this.reg_exp)) {
                    this.convert = function (current, value) {
                        var html = this.params.html
                        for (var v = 0; v < this.reg_exp.length; v++) {
                            html = html.replace(this.reg_exp[v], this.lookup[value][v])
                        }
                        return html
                    }
                } else {
                    this.convert = function (current, value) {
                        var convert_value = this.determine_value(value)
                        return this.determine_html(convert_value, current).replace(this.reg_exp, this.lookup[convert_value])
                    }.bind(this)
                }
            },

            Html: function (column, params, table) {
                django_datatables.BaseProcessAjaxData.call(this, column, params, table)
                this.convert = function () {
                    return params.html
                }
            },

            ValueInColumn: function (column, params, table) {
                django_datatables.BaseProcessAjaxData.call(this, column, params, table)
                var new_value
                this.convert = function (current, value) {
                    if (value.indexOf(params.value) >= 0) {
                        new_value = params.choices[0]
                    } else {
                        new_value = params.choices[1]
                    }
                    if (params.html === undefined) {
                        return current.replace(params.var, new_value)
                    } else {
                        return params.html.replace(params.var, new_value)
                    }
                }.bind(this)

            },

            MergeArray: function (column, params, table) {
                django_datatables.BaseProcessAjaxData.call(this, column, params, table)
                if (params.separator == undefined){
                    this.separator = ' '
                } else{
                    this.separator = params.separator
                }
                if (params.default){
                    this.convert = function (current, row) {
                        try {
                            var return_val = current.slice(0, current.length - 1).filter(function (l) {
                                return l != '' && l != null;
                            }).join(this.separator)
                        } catch (e) {
                            return ''
                        }
                        if (return_val == '' && current[current.length - 1] != null && current[current.length - 1].length > 0) {
                            return current[current.length - 1]
                        }
                        return return_val
                    }.bind(this)
                } else{
                    this.convert = function (current, row) {
                        try {
                            return current.filter(function (l) {
                                return l != '' && l != null;
                            }).join(this.separator)
                        } catch (e) {
                            return ''
                        }
                    }.bind(this)
                }
            },

            currency:  function (column, params, table) {
                django_datatables.BaseProcessAjaxData.call(this, column, params, table)
                if(params.decimal_places === undefined) {
                    params.decimal_places = 2;
                }
                if(params.locale === undefined) {
                    params.locale = "en-GB";
                }
                this.convert = function (current, value, meta, row, type){
                    var colour = null;
                    if(Array.isArray(current)) {
                        if(params.multi_currency===true){
                            params.currency_code = current[1];
                            current = current[0];
                        } else {
                            colour = current[1];
                            current = current[0];
                        }
                    }
                    if (current === null) {
                        return ''
                    }
                    if (type === 'display' || type === 'filter') {
                        value = parseFloat(current).toLocaleString(params.locale,
                            {style: "currency", currency: params.currency_code,
                                    minimumFractionDigits: params.decimal_places
                            });
                        if (colour) {
                            value = `<span style="color: ${colour}">${value}</span>`;
                        }
                        return value;
                    }
                    return current
                }.bind(this)
            }
        }

        for (var dp in data_processing) {
            data_processing[dp].prototype = Object.create(BaseProcessAjaxData.prototype);
        }

        function PythonTable(html_id, tablesetup) {

            this.initsetup = tablesetup
            this.filters = []
            this.plugins = []
            this.table_id = html_id
            this.selected = []

            django_datatables.DataTables[html_id] = this
            for (var i = 0; i < tablesetup.colOptions.length; i++) {
                if (tablesetup.colOptions[i]['render'] != undefined) {
                    tablesetup.tableOptions.columnDefs[i].render = new django_datatables.column_render(i, tablesetup.colOptions[i]['render'], this)
                }
            }

            this.postInit = function (settings) {
                this.dt = wrapApi(settings ? new DataTable.Api(settings) : (this.dt || new DataTable.Api('#' + html_id)))
                this.table = this.dt

                this.table.api().on('stateSaveParams', function (e, settings, data) {
                    this.exec_filter('save_state', data)
                    for (var c=0;c < data.columns.length;c++){
                        data.columns[c].visible = this.initsetup.colOptions[c].hidden != true;
                    }
                }.bind(this))
                if (typeof (django_datatables.setup[html_id].filters) !== 'undefined') {
                    this.filters = django_datatables.setup[html_id].filters
                    django_datatables.setup[html_id].filters = []
                }
                if (typeof (django_datatables.setup[html_id].plugins) !== 'undefined') {
                    this.plugins = django_datatables.setup[html_id].plugins
                    django_datatables.setup[html_id].plugins = []
                }
                this.exec_filter('init', this)
                this.init_filters()
                this.exec_filter('html')
                var state_data = this.table.api().state.loaded()
                this.exec_plugins('init', this, state_data)
                this.table.api().on('search', function () {
                    this.exec_filter('reset')
                }.bind(this));

                this.table.api().on('draw', function () {
                    this.proc_filters(this)
                    this.exec_filter('refresh')
                    this.exec_plugins('refresh', this)
                    var tableNode = this.table.api().table().node();
                    qsa('form input', tableNode).forEach(function (input) {
                        if (input.dataset.dtNavBound) return;
                        input.dataset.dtNavBound = '1';
                        input.addEventListener('keydown', function (e) {
                            if (e.keyCode === 38) {
                                var prev = closest(e.target, 'tr');
                                prev = prev && prev.previousElementSibling;
                                var prevInput = prev && prev.querySelector('input');
                                if (prevInput) prevInput.focus();
                                e.preventDefault();
                            }
                            if (e.keyCode === 13 | e.keyCode === 40) {
                                var next = closest(e.target, 'tr');
                                next = next && next.nextElementSibling;
                                var nextInput = next && next.querySelector('input');
                                if (nextInput) nextInput.focus();
                                e.preventDefault();
                            }
                        });
                    });
                }.bind(this));
                this.exec_filter('reset')
                this.table.api().draw()
                var queued = init_callbacks[html_id] || [];
                init_callbacks[html_id] = [];
                queued.forEach(function (callback) {
                    callback(this)
                }.bind(this))
            }.bind(this)


            var dataTable_setup = {
                /*  stripeClasses:['a', 'a'], */
                orderCellsTop: true,
                pageLength: 25,
                fixedHeader: true,
                orderClasses: false,
                stateSave: true,
                deferRender: true,
                layout: {
                    topStart: null,
                    topEnd: null,
                    bottomStart: 'info',
                    bottomEnd: 'paging'
                },
                initComplete: this.postInit,
            }
            if (tablesetup.tableOptions.data === undefined) {
                var csrf = ajax_helpers.getCookie('csrftoken');
                var url;
                if (tablesetup.tableOptions.ajax_url !== undefined){
                    url = tablesetup.tableOptions.ajax_url
                } else {
                    url = window.location.pathname + window.location.search
                }
                dataTable_setup.ajax = {
                    'url': url,
                    "type": "POST",
                    "data": {"csrfmiddlewaretoken": csrf, table_id: html_id, datatable_data: true}
                }
            }

            if (tablesetup.tableOptions.column_id !== undefined && tablesetup.tableOptions.column_id != null) {
                dataTable_setup.rowId = function (row) {
                    return 'i' + row[tablesetup.tableOptions.column_id];
                }
            }
            Object.assign(dataTable_setup, tablesetup.tableOptions)
            init_setup(html_id)
            if (django_datatables.setup[html_id].datatable_setup != undefined){
                Object.assign(dataTable_setup, django_datatables.setup[html_id].datatable_setup)
            }
            if (dataTable_setup.dom) {
                dataTable_setup.layout = layoutFromDom(dataTable_setup.dom);
                delete dataTable_setup.dom;
            }
            if (dataTable_setup.pageLength != null) {
                var parsedLength = parseInt(dataTable_setup.pageLength, 10);
                if (!isNaN(parsedLength)) dataTable_setup.pageLength = parsedLength;
            }
            var prevStateLoad = dataTable_setup.stateLoadParams;
            dataTable_setup.stateLoadParams = function (settings, data) {
                if (data && data.length != null) {
                    var savedLength = parseInt(data.length, 10);
                    if (!isNaN(savedLength)) data.length = savedLength;
                }
                if (typeof prevStateLoad === 'function') {
                    return prevStateLoad(settings, data);
                }
            };
            if (typeof (tablesetup.tableOptions.rowGroup) != 'undefined') {
                dataTable_setup['rowGroup'] =
                    {
                        dataSrc: tablesetup.field_ids.indexOf(tablesetup.tableOptions.rowGroup.dataSrc),
                        endRender: function (rows, group) {
                            var sums = Array(rows.data()[0].length).fill('')
                            tablesetup.tableOptions.rowGroup.sumColumns.forEach(
                                function (column) {
                                    var column_no = tablesetup.field_ids.indexOf(column)
                                    var sum = rows.data().pluck(column_no).reduce(
                                        function (a, b) {
                                            return a + parseFloat(b)
                                        }, 0)
                                    sums[column_no] = sum
                                })
                            var sums_row = ''
                            for (c = 0; c < sums.length; c++) {
                                if (tablesetup.colOptions[c].hidden != true) {
                                    if (typeof (sums[c]) == 'number') {
                                        sums_row += '<td class="dt-right">' + sums[c].toFixed(2) + '</td>'
                                    } else {
                                        sums_row += '<td></td>'
                                    }
                                }
                            }
                            var tr = document.createElement('tr')
                            tr.innerHTML = sums_row
                            return tr
                        },
                        startClassName: 'table-info font-weight-bold',
                        endClassName: 'font-weight-bold white text-right'
                    }
            }

            this.dt = wrapApi(new DataTable('#' + this.table_id, dataTable_setup));
            this.table = this.dt;
            this.bind_xhr();
            if (this.initsetup.tableOptions.row_href) {
                on(qs('#' + html_id), 'click', function (event) {
                    if (event.target.matches('input[type="checkbox"]') || closest(event.target, 'td') && closest(event.target, 'td').querySelector('input[type="checkbox"]')) {
                        event.stopPropagation();
                        return;
                    }

                    var p_table = django_datatables.DataTables[html_id];
                    var row_id = this.id;
                    var row_data = p_table.table.api().row('#' + row_id).data();
                    var href_render = new django_datatables.column_render(0, p_table.initsetup.tableOptions.row_href, p_table);
                    window.location.href = href_render('', null, row_data);
                }, 'tbody tr');
            }
        }

        PythonTable.prototype.bind_xhr = function (extra) {
            var self = this;
            this._xhrExtra = extra;
            if (this._xhrBound) return;
            this._xhrBound = true;
            this.table.api().on('xhr', function (e, settings, json) {
                if (json && json.ajax_commands != undefined){
                    ajax_helpers.process_commands(json.ajax_commands)
                }
                if (self._xhrExtra) {
                    self._xhrExtra(json)
                }
            })
        }

        PythonTable.prototype.exec_filter = function (function_name, data) {
            for (var i = 0; i < this.filters.length; i++) {
                if (function_name in this.filters[i]) {
                    this.filters[i][function_name](data)
                }
            }
        }

        PythonTable.prototype.exec_plugins = function (function_name, data, extra_data) {
            for (var i = 0; i < this.plugins.length; i++) {
                if (function_name in this.plugins[i]) {
                    this.plugins[i][function_name](data, extra_data)
                }
            }
        }

        PythonTable.prototype.init_filters = function () {
            this.table.api().rows().data().each(function (row) {
                this.filters.forEach(function (filter) {
                    if (filter.filter_calcs != undefined) {
                        filter.filter_calcs.init_calcs(row)
                    }
                })
            }.bind(this))
        }

        PythonTable.prototype.proc_filters = function () {
            this.filters.forEach(function (filter) {
                if (filter.filter_calcs != undefined) {
                    filter.filter_calcs.clear_calcs()
                }
            })
            this.table.api().rows({"filter": "applied"}).data().each(function (row) {
                this.filters.forEach(function (filter) {
                    if (filter.filter_calcs != undefined) {
                        filter.filter_calcs.add_calcs(row)
                    }
                })
            }.bind(this))
        }

        PythonTable.prototype.find_column = function (id) {
            for (var j = 0; j < this.initsetup.tableOptions.columnDefs.length; j++) {
                if (this.initsetup.tableOptions.columnDefs[j]['name'] === id) {
                    return j
                }
            }
        }

        PythonTable.prototype.reset_table = function () {
            this.exec_filter('clear')
            this.exec_plugins('clear')
            if (this.initsetup.tableOptions.order !== undefined) {
                this.table.api().order(this.initsetup.tableOptions.order)
            } else {
                this.table.api().order([])
            }
            for (var c=0; c<this.initsetup.colOptions.length;c++){
                this.table.api().column(c).visible(this.initsetup.colOptions[c].hidden != true, false)
            }
            this.table.api().draw()
        }

        PythonTable.prototype.send_row = function (command, row_id, column) {
            var row = this.table.api().row('#' + row_id)
            var row_data = row.data()
            var form = row.node() && row.node().querySelector('form')
            var row_inputs = serializeForm(form)
            var data = {
                'row': command, 'row_data': JSON.stringify(row_data), 'row_no': row_id, 'table_id': this.table_id,
                'column': column, 'inputs': row_inputs
            }
            ajax_helpers.post_json({data: data})
        }

        PythonTable.prototype.send_column = function (command, column, data) {
            var acc = this.table.api().column(this.find_column(column), {"filter": "applied"}).data().reduce(function (acc, current) {
                acc.push(current);
                return acc;
            }, []);
            if (data === undefined) {
                data = {};
            }
            data.column_data = JSON.stringify(acc);
            data.column = command;
            data.table_id = this.table_id;
            ajax_helpers.post_json({data: data});
        };


        return {
            BaseProcessAjaxData,
            data_processing,
            setup,
            add_filter,
            add_plugin,
            DataTables,
            FilterCalcs,
            FilterBase,
            PivotFilter,
            column_render,
            utilities,
            add_to_setup,
            b_r,
            PythonTable,
            make_edit,
            row_send,
            column_select,
            select_item,
            qs,
            qsa,
            on,
            closest,
            addClass,
            removeClass,
            toggleClass,
            hasClass,
            ready,
            sortable,
            on_table_init,
            toggleCollapse,
            elementOf,
        }
    }()
}


function rep_options(html, option_dict) {
    for (var o in option_dict) {
        var option = new RegExp('%' + o, 'g')
        html = html.replace(option, option_dict[o])
    }
    return html
}


django_datatables.ready(function () {
    if (window.DataTable && typeof DataTable.datetime === 'function') {
        DataTable.datetime("DD/MM/YYYY");
        DataTable.datetime("DD/MM/YYYY HH:mm");
    }
});
