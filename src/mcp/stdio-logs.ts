// Import before application services so their diagnostics never enter JSON-RPC stdout.
console.log = console.error.bind(console);
