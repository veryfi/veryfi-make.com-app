/**
 * IML tests for transformConfidence.
 *
 * Make's IML test runner exposes Mocha-style `it`/`describe` and Chai's `assert`.
 * The tested function is invoked from the global scope by name.
 */

it('returns scalar values unchanged', function () {
    assert.equal(transformConfidence(null), null);
    assert.equal(transformConfidence(undefined), undefined);
    assert.equal(transformConfidence(42), 42);
    assert.equal(transformConfidence('hello'), 'hello');
});

it('passes plain (non-confidence) responses through unchanged', function () {
    var input = { invoice_number: '0998811', total: 329.74, tags: [] };
    var out = transformConfidence(input);
    assert.deepEqual(out, input);
});

it('flattens a root-level confidence object', function () {
    var input = {
        invoice_number: { value: '0998811', score: 0.93, ocr_score: 0.98 }
    };
    var out = transformConfidence(input);
    assert.equal(out.invoice_number, '0998811');
    assert.equal(out.invoice_number__score, 0.93);
    assert.equal(out.invoice_number__ocr_score, 0.98);
});

it('flattens nested confidence objects with double-underscore prefix', function () {
    var input = {
        vendor: {
            name: { value: 'Rumpke', score: 0.91, ocr_score: 0.97 },
            country_code: 'US'
        }
    };
    var out = transformConfidence(input);
    assert.equal(out.vendor.name, 'Rumpke');
    assert.equal(out.vendor.country_code, 'US');
    assert.equal(out.vendor__name__score, 0.91);
    assert.equal(out.vendor__name__ocr_score, 0.97);
});

it('unwraps confidence objects inside array elements', function () {
    var input = {
        line_items: [
            {
                description: { value: 'Widget', score: 0.88 },
                total: { value: 9.99, score: 0.95, ocr_score: 0.99 }
            },
            { description: 'Plain', total: 1.0 }
        ]
    };
    var out = transformConfidence(input);
    assert.equal(out.line_items[0].description, 'Widget');
    assert.equal(out.line_items[0].total, 9.99);
    assert.equal(out.line_items[1].description, 'Plain');
    assert.equal(out.line_items[1].total, 1.0);
});

it('omits score keys when score / ocr_score are missing or null', function () {
    var input = {
        invoice_number: { value: '123', score: null }
    };
    var out = transformConfidence(input);
    assert.equal(out.invoice_number, '123');
    assert.equal(out.invoice_number__score, undefined);
    assert.equal(out.invoice_number__ocr_score, undefined);
});
