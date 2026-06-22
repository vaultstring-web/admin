/**
 * Copy admin/messages/en.json structure into other locale files (English fallback).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const messagesDir = path.join(__dirname, '..', 'messages');
const LOCALES = ['fr', 'pt', 'sw', 'ar', 'zh', 'ja', 'am', 'yo', 'ha', 'zu', 'ny'];

const en = JSON.parse(fs.readFileSync(path.join(messagesDir, 'en.json'), 'utf8'));

const patches = {
  fr: {
    'Sidebar.groups.overview': 'Vue d’ensemble',
    'Sidebar.groups.operations': 'Opérations',
    'Sidebar.groups.riskOps': 'Risque et conformité',
    'Sidebar.groups.usersAccounts': 'Utilisateurs et portefeuilles',
    'Sidebar.groups.finance': 'Flux monétaires',
    'Sidebar.items.operationsDashboard': 'Tableau de bord opérations',
    'Sidebar.items.notifications': 'Notifications',
    'Sidebar.items.operationsQueue': 'File d’opérations',
    'Sidebar.items.reports': 'Rapports',
    'Sidebar.items.securityCenter': 'Centre de sécurité',
    'Sidebar.items.investigationCases': 'Dossiers d’enquête',
    'Sidebar.items.compliance': 'Conformité',
    'Sidebar.items.auditLog': 'Journal d’audit',
    'Sidebar.items.allCustomers': 'Tous les clients',
    'Sidebar.items.merchants': 'Marchands',
    'Sidebar.items.wallets': 'Portefeuilles',
    'Sidebar.items.transactions': 'Transactions',
    'Sidebar.items.banking': 'Services bancaires',
    'Sidebar.items.fxRates': 'Taux de change',
    'Sidebar.items.blockchainLedger': 'Registre blockchain',
    'Table.actions': 'Actions',
    'Empty.noEvents': 'Aucun événement trouvé.',
    'Empty.noCustomers': 'Aucun client trouvé',
    'Empty.noWallets': 'Aucun portefeuille trouvé',
    'Empty.noActiveAlerts': 'Aucune alerte active',
  },
  zu: {
    'Sidebar.groups.overview': 'Ukubuka konke',
    'Sidebar.groups.operations': 'Imisebenzi',
    'Sidebar.groups.riskOps': 'Ubungozi nokuthobela',
    'Sidebar.groups.usersAccounts': 'Abasebenzisi namawalethi',
    'Sidebar.groups.finance': 'Ukunyakaza kwemali',
    'Sidebar.items.operationsDashboard': 'Ideshibhodi yemisebenzi',
    'Sidebar.items.notifications': 'Izaziso',
    'Sidebar.items.allCustomers': 'Bonke amakhasimende',
    'Sidebar.items.wallets': 'Ama-wallet',
    'Sidebar.items.transactions': 'Ukuthengiselana',
    'Table.actions': 'Izenzo',
    'Empty.noEvents': 'Ayikho imicimbi etholakele.',
    'Empty.noCustomers': 'Abekho amakhasimende atholakele',
    'Empty.noWallets': 'Awukho ama-wallet atholakele',
  },
  ha: {
    'Sidebar.groups.overview': 'Bayyini',
    'Sidebar.groups.operations': 'Ayyuka',
    'Sidebar.groups.riskOps': 'Haɗari da bin doka',
    'Sidebar.groups.usersAccounts': 'Masu amfani da wallets',
    'Sidebar.groups.finance': 'Motsin kuɗi',
    'Sidebar.items.operationsDashboard': 'Allon aikin aiki',
    'Sidebar.items.notifications': 'Sanarwa',
    'Sidebar.items.allCustomers': 'Duk abokan ciniki',
    'Sidebar.items.wallets': 'Wallets',
    'Sidebar.items.transactions': 'Ma’amaloli',
    'Table.actions': 'Ayyuka',
    'Empty.noEvents': 'Babu abubuwan da aka samu.',
    'Empty.noCustomers': 'Babu abokan ciniki da aka samu',
    'Empty.noWallets': 'Babu wallets da aka samu',
  },
};

function setByPath(obj, dotPath, value) {
  const parts = dotPath.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const p = parts[i];
    if (!cur[p] || typeof cur[p] !== 'object') cur[p] = {};
    cur = cur[p];
  }
  cur[parts[parts.length - 1]] = value;
}

function flatten(obj, prefix = '', out = {}) {
  if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) return out;
  for (const [k, v] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'object' && v !== null && !Array.isArray(v)) flatten(v, next, out);
    else out[next] = v;
  }
  return out;
}

const enFlat = flatten(en);

for (const locale of LOCALES) {
  const data = JSON.parse(JSON.stringify(en));
  const patch = patches[locale] || {};
  for (const [key, value] of Object.entries(enFlat)) {
    if (patch[key]) setByPath(data, key, patch[key]);
  }
  for (const [key, value] of Object.entries(patch)) {
    if (!(key in enFlat)) setByPath(data, key, value);
  }
  fs.writeFileSync(path.join(messagesDir, `${locale}.json`), `${JSON.stringify(data, null, 2)}\n`);
  console.log(`Wrote messages/${locale}.json (${Object.keys(patch).length} translated keys)`);
}
