// Exact homepage routes and isolated assets only; all other routes keep their workers.
export default {async fetch(request,env){return env.ASSETS.fetch(request);}};
