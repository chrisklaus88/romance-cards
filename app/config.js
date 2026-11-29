// Public configuration. Nothing secret belongs here.
window.RC_CONFIG = {
  // URL of the Cloudflare Worker that stores push subscriptions and sends notifications
  WORKER_URL: 'https://romance-cards-push.romance-cards-push.workers.dev',
  // VAPID public key (base64url, uncompressed P-256 point). The private key lives only in the Worker secret.
  VAPID_PUBLIC_KEY: 'BIhVVpNlgGhkw6MIrcsBW3okwb77dh-nCENflhj5E1CVHjnuIAOkm80hRpPMt2JNKVis1gjEvfdmz1QuOcDmCKc'
};
