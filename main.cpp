#include <iostream>
#include <cmath>
#include <iomanip>

using namespace std;

double f(double x) {
    return exp(-x) * cos(x) - (x * x * x) + 2.0;
}

double df(double x) {
    return -exp(-x) * (cos(x) + sin(x)) - (3.0 * x * x);
}

void bisection(int p) {
    double a, b;
    int iterations;
    cout << "Enter lower bound (a): ";
    cin >> a;
    cout << "Enter upper bound (b): ";
    cin >> b;
    cout << "Enter number of iterations: ";
    cin >> iterations;

    if (iterations <= 0 || a == b) {
        cout << "Invalid input." << endl;
        return;
    }
    if (a > b) { double t = a; a = b; b = t; }

    double fa = f(a), fb = f(b);
    if ((fa > 0) == (fb > 0) && fa != 0 && fb != 0) {
        cout << "Invalid input: f(a) and f(b) must have opposite signs." << endl;
        return;
    }

    double c = a;
    cout << fixed << setprecision(p);
    cout << "\nIter\ta\t\tb\t\tc\t\tf(c)\n";
    for (int i = 1; i <= iterations; i++) {
        c = a + (b - a) / 2.0;
        double fc = f(c);
        cout << i << "\t" << a << "\t" << b << "\t" << c << "\t" << fc << endl;
        if (fc == 0.0) break;
        if ((fa > 0) != (fc > 0)) { b = c; fb = fc; }
        else { a = c; fa = fc; }
    }
    cout << "\nApproximate root: " << c << "\nf(root) = " << f(c) << endl;
}

void newtonRaphson(int p) {
    double x0;
    int iterations;
    cout << "Enter initial guess (x0): ";
    cin >> x0;
    cout << "Enter number of iterations: ";
    cin >> iterations;

    if (iterations <= 0) {
        cout << "Invalid input." << endl;
        return;
    }

    double x1 = x0;
    cout << fixed << setprecision(p);
    cout << "\nIter\tx0\t\tf(x0)\t\tf'(x0)\t\tx1\n";
    for (int i = 1; i <= iterations; i++) {
        double fx = f(x0), dfx = df(x0);
        if (fabs(dfx) < 1e-12) {
            cout << "Division by zero error." << endl;
            return;
        }
        x1 = x0 - (fx / dfx);
        cout << i << "\t" << x0 << "\t" << fx << "\t" << dfx << "\t" << x1 << endl;
        if (f(x1) == 0.0 || fabs(x1 - x0) < 1e-12) break;
        x0 = x1;
    }
    cout << "\nApproximate root: " << x1 << "\nf(root) = " << f(x1) << endl;
}

int main() {
    int x, p;
    cout << "Enter decimal precision (1-15): ";
    cin >> p;
    if (p < 1 || p > 15) p = 6;

    while (true) {
        cout << "\n1. Bisection Method\n2. Newton-Raphson Method\nChoice: ";
        cin >> x;
        if (x == 1) bisection(p);
        else if (x == 2) newtonRaphson(p);
        else cout << "Invalid choice." << endl;

        cout << "\nUse another method? (1 for yes): ";
        cin >> x;
        if (x != 1) break;
    }
    return 0;
}
