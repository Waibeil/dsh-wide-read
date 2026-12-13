/**
 * Host half of dsh-wide-read.
 *
 * No services, no routes, no model-facing surface: the whole effect is the
 * client stylesheet in ./client.js. This file exists because a bundle patch row
 * needs a resolvable host module.
 */
export const name = 'dsh-wide-read'

export function apply() {}
