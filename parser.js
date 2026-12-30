(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CINParser = api;
  root.parseLine = api.parseLine;
  root.parseList = api.parseList;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const STATES = {
    AP: 'Andhra Pradesh', AR: 'Arunachal Pradesh', AS: 'Assam', BR: 'Bihar',
    CG: 'Chhattisgarh', CT: 'Chhattisgarh', CH: 'Chandigarh', DN: 'Dadra and Nagar Haveli',
    DD: 'Daman and Diu', DL: 'Delhi', GA: 'Goa', GJ: 'Gujarat',
    HR: 'Haryana', HP: 'Himachal Pradesh', JH: 'Jharkhand', KA: 'Karnataka',
    KL: 'Kerala', LA: 'Ladakh', LD: 'Lakshadweep', MP: 'Madhya Pradesh',
    MH: 'Maharashtra', MN: 'Manipur', ML: 'Meghalaya', MZ: 'Mizoram',
    NL: 'Nagaland', OR: 'Odisha', OD: 'Odisha', PY: 'Puducherry', PB: 'Punjab',
    RJ: 'Rajasthan', SK: 'Sikkim', TN: 'Tamil Nadu', TG: 'Telangana', TS: 'Telangana',
    TR: 'Tripura', UP: 'Uttar Pradesh', UT: 'Uttarakhand', UA: 'Uttarakhand',
    UK: 'Uttarakhand', WB: 'West Bengal', AN: 'Andaman and Nicobar Islands'
  };

  const TYPES = {
    PLC: ['Public limited company', 'Public'],
    PTC: ['Private limited company', 'Private'],
    OPC: ['One-person company', 'One-person company'],
    GOI: ['Government company', 'Government'],
    GAP: ['Government company', 'Government'],
    SGC: ['State government company', 'Government'],
    NPL: ['Not-for-profit company', 'Non-profit'],
    FTC: ['Foreign company', 'Foreign company'],
    FLC: ['Foreign listed company', 'Foreign company'],
    ULC: ['Unlimited company', 'Unlimited'],
    LLP: ['Limited liability partnership', 'LLP']
  };

  function clean(value) {
    let s = String(value ?? '').trim().replace(/[,\uFF0C;\u3001]+$/g, '').toUpperCase();
    s = s.replace(/\s+/g, '');
    return s;
  }

  function parseLine(raw, line = 1) {
    let value = clean(raw);
    const errors = [];
    const warnings = [];
    let kind = 'Unknown';

    if (/^\d/.test(value) || /^[A-Z]{3}-?[A-Z0-9]*$/.test(value)) {
      kind = 'LLP';
      const match = value.match(/^([A-Z]{3})-?(\d{4})$/);
      if (!match) {
        errors.push('LLPIN must contain 3 letters followed by 4 digits, with an optional hyphen.');
        return base(raw, value, line, kind, errors, warnings);
      }
      value = `${match[1]}-${match[2]}`;
      return {
        line,
        value,
        valid: true,
        kind: 'LLP',
        listing: 'Not applicable',
        state: 'Not applicable',
        year: null,
        type: 'Limited liability partnership',
        visibility: 'LLP',
        errors,
        warnings
      };
    }

    kind = 'Company';
    if (value.length !== 21) {
      errors.push(`CIN must be exactly 21 characters; this CIN has ${value.length} characters.`);
    }

    if (value.length === 21) {
      const listing = value[0];
      const industry = value.slice(1, 6);
      const stateCode = value.slice(6, 8);
      const yearText = value.slice(8, 12);
      const typeCode = value.slice(12, 15);
      const registration = value.slice(15);
      const typeInfo = TYPES[typeCode];
      const year = /^\d{4}$/.test(yearText) ? Number(yearText) : null;
      const now = new Date().getFullYear();

      if (!/^[LU]$/.test(listing)) {
        errors.push('Character 1 must be L (listed) or U (unlisted).');
      }
      if (!/^\d{5}$/.test(industry)) {
        errors.push('Characters 2-6 (industry code) must be 5 digits.');
      }
      if (!/^[A-Z]{2}$/.test(stateCode)) {
        errors.push('Characters 7-8 (state code) must be 2 letters.');
      } else if (!STATES[stateCode]) {
        warnings.push(`Unknown state code ${stateCode}; confirm the number on the MCA portal.`);
      }
      if (!/^\d{4}$/.test(yearText)) {
        errors.push('Characters 9-12 (year) must be 4 digits.');
      } else if (year < 1857 || year > now) {
        errors.push(`Year ${yearText} is outside the valid range (1857-${now}).`);
      }
      if (!/^[A-Z]{3}$/.test(typeCode)) {
        errors.push('Characters 13-15 (company type) must be 3 letters.');
      } else if (!typeInfo) {
        errors.push(`Unknown company type code ${typeCode}.`);
      }
      if (!/^\d{6}$/.test(registration)) {
        errors.push('Characters 16-21 (registration number) must be 6 digits.');
      }

      return {
        line,
        value,
        valid: errors.length === 0,
        kind: 'Company',
        listing: listing === 'L' ? 'Listed' : listing === 'U' ? 'Unlisted' : 'Unknown',
        state: STATES[stateCode] || null,
        year,
        type: typeInfo ? typeInfo[0] : null,
        visibility: typeInfo ? typeInfo[1] : null,
        errors,
        warnings
      };
    }

    return base(raw, value, line, kind, errors, warnings);
  }

  function base(raw, value, line, kind, errors, warnings) {
    return {
      line,
      value,
      valid: false,
      kind,
      listing: null,
      state: null,
      year: null,
      type: null,
      visibility: null,
      errors,
      warnings
    };
  }

  function parseList(text) {
    const rows = [];
    const seen = new Map();
    String(text ?? '').split(/\r?\n/).forEach((line, index) => {
      const raw = line.trim();
      if (!raw) return;
      const result = parseLine(raw, index + 1);
      const key = result.value;
      if (seen.has(key)) result.duplicateOf = seen.get(key);
      else seen.set(key, result.line);
      rows.push(result);
    });
    return rows;
  }

  return { parseLine, parseList, STATES, TYPES };
});
