export default {
  root: 'client-src',
  build: {
    outDir: '../client-dist'
  },
  server: {
    host: true,   // listen on all interfaces
    port: 8081,   // dev-server for client has a different PORT than the backend (3000)
    proxy: {
      '/api': {
        target: `http://127.0.0.1:${process.env.PORT || 3000}`,
        changeOrigin: true,
      }
    }
  }
};
