/**
 * Flattens a Veryfi response that was returned with `confidence_details: true`.
 *
 * When confidence details are enabled, scalar fields become objects of the form
 * `{ value, score, ocr_score }`. This helper rewrites the response so that:
 *
 *   1. Every confidence object is replaced by its `value` at the same path.
 *   2. Two extra keys per original field are added at the root level:
 *        <field>__score        -> the confidence score
 *        <field>__ocr_score    -> the OCR score
 *      For nested objects (e.g. `vendor.name`), the flattened keys use the
 *      double-underscore separator: `vendor__name__score`, `vendor__name__ocr_score`.
 *   3. Arrays are walked one level deep. Each array element keeps its native
 *      shape, but any confidence objects inside an element become their `value`.
 *
 * Designed to mirror the transformation the Veryfi Zapier app applies, so that
 * scenarios migrating from Zapier see the same field names. Veryfi-native
 * (nested) responses pass through unchanged.
 *
 * Usage in IML:
 *   "{{transformConfidence(body)}}"
 */
function transformConfidence(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
        return input;
    }

    var isConfidenceObject = function (val) {
        return (
            val !== null &&
            typeof val === 'object' &&
            !Array.isArray(val) &&
            Object.prototype.hasOwnProperty.call(val, 'value')
        );
    };

    var addScores = function (target, prefix, src) {
        if (
            src &&
            Object.prototype.hasOwnProperty.call(src, 'score') &&
            src.score !== null &&
            src.score !== undefined
        ) {
            target[prefix + '__score'] = src.score;
        }
        if (
            src &&
            Object.prototype.hasOwnProperty.call(src, 'ocr_score') &&
            src.ocr_score !== null &&
            src.ocr_score !== undefined
        ) {
            target[prefix + '__ocr_score'] = src.ocr_score;
        }
    };

    var output = {};

    for (var key in input) {
        if (!Object.prototype.hasOwnProperty.call(input, key)) continue;

        var value = input[key];

        if (isConfidenceObject(value)) {
            output[key] = value.value;
            addScores(output, key, value);
            continue;
        }

        if (Array.isArray(value)) {
            output[key] = value.map(function (item) {
                if (item === null || typeof item !== 'object' || Array.isArray(item)) {
                    return item;
                }
                var clone = {};
                for (var ik in item) {
                    if (!Object.prototype.hasOwnProperty.call(item, ik)) continue;
                    clone[ik] = isConfidenceObject(item[ik]) ? item[ik].value : item[ik];
                }
                return clone;
            });
            continue;
        }

        if (value !== null && typeof value === 'object') {
            var nested = {};
            for (var sk in value) {
                if (!Object.prototype.hasOwnProperty.call(value, sk)) continue;
                var sv = value[sk];
                if (isConfidenceObject(sv)) {
                    nested[sk] = sv.value;
                    addScores(output, key + '__' + sk, sv);
                } else {
                    nested[sk] = sv;
                }
            }
            output[key] = nested;
            continue;
        }

        output[key] = value;
    }

    return output;
}
