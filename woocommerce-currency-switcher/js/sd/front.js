'use strict';

window.addEventListener('load', function () {

    //only the switchers the server printed: each has a key, and its data comes from the script the server printed after it,
    //never from the markup, which the content of a post (or a copy from another page) could bring.
    //A page without the registry at all is a page cached before 2.5.8: its switchers are drawn from the markup,
    //as before, but that data is not trusted (see woocs_sd_untrusted_settings/options) and is shown as text.
    let registry = window.woocs_sd_instances;
    let cached_before = typeof registry === 'undefined';
    if (!cached_before && (!registry || registry.woocs_sd !== 1)) {
        return;
    }

    let selectrons = document.querySelectorAll(cached_before ? 'div[data-woocs-sd]' : 'div[data-woocs-sd][data-woocs-sd-key]');

    if (selectrons.length > 0) {
        Array.from(selectrons).forEach(function (div) {
            let settings = null;
            let options = null;
            if (cached_before) {
                try {
                    settings = woocs_sd_untrusted_settings(JSON.parse(div.getAttribute('data-woocs-sd')));
                    options = woocs_sd_untrusted_options(JSON.parse(div.getAttribute('data-woocs-sd-currencies')));
                } catch (e) {
                    return;
                }
            } else {
                let key = div.getAttribute('data-woocs-sd-key');
                if (key === 'woocs_sd' || !Object.prototype.hasOwnProperty.call(registry, key)) {
                    return;
                }
                //a copy: the same key may be on the page twice
                settings = JSON.parse(JSON.stringify(registry[key].settings));
                options = JSON.parse(JSON.stringify(registry[key].currencies));
            }

            div.innerHTML = '';

            if (typeof settings.title_value !== 'undefined') {
                options.forEach(function (o, k) {
                    let title = settings.title_value;

                    if (title.length > 0) {
                        title = title.replace(/__CODE__/gi, o.title);
                        title = title.replace(/__SIGN__/gi, o.sign);
                        title = title.replace(/__DESCR__/gi, o.text);
                        options[k].title = title;
                    }
                });
            }

            settings.title_value = '';//!!important

            let data = {
                options: options,
                selected: woocs_current_currency.name,
                width: (settings.width ? settings.width : 500) + 'px',
                imgpos: typeof settings.img_pos !== 'undefined' ? (settings.img_pos ? 'right' : 'left') : 'right',
                max_open_height: settings.max_open_height ? settings.max_open_height : 300
            };

            let selectron = new Selectron23(div, data);
            selectron.applyDesignSettings(settings);

            selectron.onSelect = function () {
                woocs_redirect(this.value);
            };
        });
    }

});

//design settings read from the markup of a page cached before 2.5.8: only what the Smart Designer editor saves,
//numbers inside the editor ranges, colors as colors, fonts as plain names; anything else is left out
function woocs_sd_untrusted_settings(s) {
    let out = {};
    if (!s || typeof s !== 'object' || Array.isArray(s)) {
        return out;
    }
    let ranges = {width: [80, 900], scale: [20, 100], title_font_size: [8, 48], border_width: [0, 10], border_radius: [0, 100], img_height: [5, 100],
        img_vertival_pos: [-20, 30], description_font_size: [8, 48], divider_size: [0, 10], max_open_height: [50, 1000]};
    let flags = ['width_p100', 'title_show', 'title_bold', 'show_img', 'img_pos', 'show_description'];
    let colors = ['title_color', 'border_color', 'description_color', 'background_color', 'pointer_color', 'divider_color'];
    let fonts = ['title_font', 'description_font'];
    Object.keys(s).forEach(function (k) {
        let v = s[k];
        if (Object.prototype.hasOwnProperty.call(ranges, k)) {
            let n = parseFloat(v);
            if (!isNaN(n) && n >= ranges[k][0] && n <= ranges[k][1]) {
                out[k] = n;
            }
        } else if (flags.indexOf(k) !== -1) {
            out[k] = parseInt(v, 10) ? 1 : 0;
        } else if (colors.indexOf(k) !== -1) {
            if (/^#[0-9a-f]{3,8}$|^rgba?\([0-9.,%\s]+\)$|^[a-z]{3,20}$/i.test(String(v))) {
                out[k] = String(v);
            }
        } else if (fonts.indexOf(k) !== -1) {
            if (/^[\w\s,'"-]{1,100}$/.test(String(v))) {
                out[k] = String(v);
            }
        } else if (k === 'title_value') {
            out[k] = String(v);
        }
    });
    return out;
}

//currencies read from the markup of a page cached before 2.5.8: the value goes into the address on a choice,
//so only a currency code; texts as strings; only data-* attributes for the title
function woocs_sd_untrusted_options(list) {
    if (!Array.isArray(list)) {
        return [];
    }
    return list.filter(function (o) {
        return o && typeof o === 'object' && /^[A-Za-z0-9_-]{1,20}$/.test(String(o.value));
    }).map(function (o) {
        let r = {value: String(o.value)};
        ['title', 'sign', 'text', 'img'].forEach(function (f) {
            if (typeof o[f] === 'string' || typeof o[f] === 'number') {
                r[f] = String(o[f]);
            }
        });
        if (o.title_attributes && typeof o.title_attributes === 'object') {
            r.title_attributes = {};
            Object.keys(o.title_attributes).forEach(function (k) {
                if (/^data-[\w.-]+$/i.test(k)) {
                    r.title_attributes[k] = String(o.title_attributes[k]);
                }
            });
        }
        return r;
    });
}

