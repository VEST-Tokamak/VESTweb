/**
 * HSDS connection configuration.
 * Values come from .env (VITE_HSDS_*) with sensible defaults.
 * In development, VITE_HSDS_URL defaults to '/hsds' which is proxied by
 * Vite's dev server to http://147.46.36.244:5101 (see vite.config.ts).
 */
export const HSDS_URL = import.meta.env.VITE_HSDS_URL ?? '/hsds'
export const HSDS_USERNAME = import.meta.env.VITE_HSDS_USERNAME ?? 'reader'
export const HSDS_PASSWORD = import.meta.env.VITE_HSDS_PASSWORD ?? 'test'
export const HSDS_BASE_DIR = import.meta.env.VITE_HSDS_BASE_DIR ?? '/public'
