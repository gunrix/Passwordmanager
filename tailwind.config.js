export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                slate: {
                    800: '#1e293b',
                    900: '#0f172a',
                    850: '#151e32',
                    950: '#020617',
                },
                indigo: {
                    500: '#6366f1',
                    950: '#1e1b4b',
                }
            },
            fontFamily: {
                sans: ['Inter', 'sans-serif'],
            },
        },
    },
    plugins: [],
}
