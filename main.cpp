#include <iostream>
#include <cmath>
#include <iomanip>

using namespace std;

// Main function: f(x) = e^(-x) * cos(x) - x^3 + 2
double f(double x)
{
    return exp(-x) * cos(x) - (x * x * x) + 2.0;
}

// Derivative for Newton-Raphson: f'(x) = -e^(-x) * (cos(x) + sin(x)) - 3x^2
double df(double x)
{
    return -exp(-x) * (cos(x) + sin(x)) - (3.0 * x * x);
}

// Rearranged function for Fixed-Point: x = cbrt(e^(-x) * cos(x) + 2)
double g(double x)
{
    return cbrt(exp(-x) * cos(x) + 2.0);
}

double bisection()
{
    double a, b, tol;
    int iterations;

    cout << "\n--- Bisection Method ---\n";
    cout << "Enter lower bound (a): ";
    cin >> a;

    cout << "Enter upper bound (b): ";
    cin >> b;

    cout << "Enter number of iterations: ";
    cin >> iterations;

    cout << "Enter tolerance (0 to run all iterations): ";
    cin >> tol;

    if (iterations <= 0)
    {
        cout << "\nNumber of iterations must be positive." << endl;
        return 0;
    }

    if (tol < 0)
    {
        cout << "\nTolerance cannot be negative." << endl;
        return 0;
    }

    if (a == b)
    {
        cout << "\nInvalid input: a and b must be different." << endl;
        return 0;
    }

    if (a > b)
    {
        double temp = a;
        a = b;
        b = temp;
    }

    double fa = f(a);
    double fb = f(b);

    if (fa == 0.0)
    {
        cout << "\nExact root found at a = " << a << endl;
        return a;
    }
    if (fb == 0.0)
    {
        cout << "\nExact root found at b = " << b << endl;
        return b;
    }
    if ((fa > 0) == (fb > 0))
    {
        cout << "\nInvalid input: f(a) and f(b) must have opposite signs." << endl;
        return 0;
    }

    double c = a;
    double prevC = a;

    cout << fixed << setprecision(6);
    cout << "\nIter\ta\t\tb\t\tc\t\tf(a)\t\tf(b)\t\tf(c)\t\tError\t\tUpdate\n";

    for (int i = 1; i <= iterations; i++)
    {
        c = a + (b - a) / 2.0;
        double fc = f(c);
        double err = (i == 1) ? fabs(b - a) / 2.0 : fabs(c - prevC);

        cout << i << "\t" << a << "\t" << b << "\t" << c << "\t"
            << fa << "\t" << fb << "\t" << fc << "\t" << err << "\t";

        if (fc == 0.0)
        {
            cout << "Exact Root!" << endl;
            break;
        }
        else if ((fa > 0) != (fc > 0))
        {
            b = c;
            fb = fc;
            cout << "b = c" << endl;
        }
        else
        {
            a = c;
            fa = fc;
            cout << "a = c" << endl;
        }

        if (tol > 0 && (fabs(fc) < tol || (i > 1 && err < tol)))
        {
            cout << "\nStopped early: tolerance reached at iteration " << i << "." << endl;
            break;
        }

        prevC = c;
    }

    cout << "\nRoot after iterations is approximately: " << c << endl;
    cout << "f(root) = " << f(c) << endl;

    return c;
}

double fixedPoint()
{
    double x0, tol;
    int iterations;

    cout << "\n--- Fixed-Point Iteration Method ---\n";
    cout << "Using g(x) = cbrt(e^(-x) * cos(x) + 2)\n";
    cout << "Enter initial guess (x0): ";
    cin >> x0;

    cout << "Enter number of iterations: ";
    cin >> iterations;

    cout << "Enter tolerance (0 to run all iterations): ";
    cin >> tol;

    if (iterations <= 0)
    {
        cout << "\nNumber of iterations must be positive." << endl;
        return 0;
    }

    if (tol < 0)
    {
        cout << "\nTolerance cannot be negative." << endl;
        return 0;
    }

    double x1 = x0;

    cout << fixed << setprecision(6);
    cout << "\nIter\tx_n\t\tx_(n+1)\t\t|x_(n+1) - x_n|\tf(x_(n+1))\n";

    for (int i = 1; i <= iterations; i++)
    {
        x1 = g(x0);

        if (isnan(x1) || isinf(x1))
        {
            cout << "\nMethod diverged at iteration " << i << "." << endl;
            return 0;
        }

        double err = fabs(x1 - x0);
        double fx1 = f(x1);

        cout << i << "\t" << x0 << "\t" << x1 << "\t" << err << "\t" << fx1 << endl;

        if (err == 0.0 || fx1 == 0.0)
        {
            cout << "\nConverged to exact value at iteration " << i << "." << endl;
            break;
        }

        if (tol > 0 && err < tol)
        {
            cout << "\nStopped early: tolerance reached at iteration " << i << "." << endl;
            break;
        }

        x0 = x1;
    }

    cout << "\nRoot after iterations is approximately: " << x1 << endl;
    cout << "f(root) = " << f(x1) << endl;

    return x1;
}

double newtonRaphson()
{
    double x0, tol;
    int iterations;

    cout << "\n--- Newton-Raphson Method ---\n";
    cout << "Enter initial guess (x0): ";
    cin >> x0;

    cout << "Enter number of iterations: ";
    cin >> iterations;

    cout << "Enter tolerance (0 to run all iterations): ";
    cin >> tol;

    if (iterations <= 0)
    {
        cout << "\nNumber of iterations must be positive." << endl;
        return 0;
    }

    if (tol < 0)
    {
        cout << "\nTolerance cannot be negative." << endl;
        return 0;
    }

    double x1 = x0;

    cout << fixed << setprecision(6);
    cout << "\nIter\tx_n\t\tf(x_n)\t\tf'(x_n)\t\tx_(n+1)\t\tError\n";

    for (int i = 1; i <= iterations; i++)
    {
        double fx = f(x0);
        double dfx = df(x0);

        if (fabs(dfx) < 1e-12)
        {
            cout << "\nDivision by zero error: f'(x) is too close to 0 at iteration " << i << "." << endl;
            return 0;
        }

        x1 = x0 - (fx / dfx);

        if (isnan(x1) || isinf(x1))
        {
            cout << "\nMethod diverged at iteration " << i << "." << endl;
            return 0;
        }

        double err = fabs(x1 - x0);

        cout << i << "\t" << x0 << "\t" << fx << "\t" << dfx << "\t"
            << x1 << "\t" << err << endl;

        if (f(x1) == 0.0 || err == 0.0)
        {
            cout << "\nExact root reached at iteration " << i << "." << endl;
            break;
        }

        if (tol > 0 && (err < tol || fabs(f(x1)) < tol))
        {
            cout << "\nStopped early: tolerance reached at iteration " << i << "." << endl;
            break;
        }

        x0 = x1;
    }

    cout << "\nRoot after iterations is approximately: " << x1 << endl;
    cout << "f(root) = " << f(x1) << endl;

    return x1;
}

double secant()
{
    double x0, x1, tol;
    int iterations;

    cout << "\n--- Secant Method ---\n";
    cout << "Enter first initial guess (x0): ";
    cin >> x0;

    cout << "Enter second initial guess (x1): ";
    cin >> x1;

    cout << "Enter number of iterations: ";
    cin >> iterations;

    cout << "Enter tolerance (0 to run all iterations): ";
    cin >> tol;

    if (iterations <= 0)
    {
        cout << "\nNumber of iterations must be positive." << endl;
        return 0;
    }

    if (tol < 0)
    {
        cout << "\nTolerance cannot be negative." << endl;
        return 0;
    }

    if (x0 == x1)
    {
        cout << "\nInvalid input: x0 and x1 must be different." << endl;
        return 0;
    }

    double x2 = x1;
    double fx0 = f(x0);
    double fx1 = f(x1);

    cout << fixed << setprecision(6);
    cout << "\nIter\tx_(n-1)\t\tx_n\t\tf(x_(n-1))\tf(x_n)\t\tx_(n+1)\t\tError\n";

    for (int i = 1; i <= iterations; i++)
    {
        double denom = fx1 - fx0;

        if (fabs(denom) < 1e-12)
        {
            cout << "\nDivision by zero error: f(x1) - f(x0) is too close to 0 at iteration " << i << "." << endl;
            break;
        }

        x2 = x1 - (fx1 * (x1 - x0)) / denom;

        if (isnan(x2) || isinf(x2))
        {
            cout << "\nMethod diverged at iteration " << i << "." << endl;
            return 0;
        }

        double err = fabs(x2 - x1);

        cout << i << "\t" << x0 << "\t" << x1 << "\t"
            << fx0 << "\t" << fx1 << "\t" << x2 << "\t" << err << endl;

        if (f(x2) == 0.0 || err == 0.0)
        {
            cout << "\nExact root reached at iteration " << i << "." << endl;
            break;
        }

        if (tol > 0 && err < tol)
        {
            cout << "\nStopped early: tolerance reached at iteration " << i << "." << endl;
            break;
        }

        x0 = x1;
        fx0 = fx1;
        x1 = x2;
        fx1 = f(x2);
    }

    cout << "\nRoot after iterations is approximately: " << x2 << endl;
    cout << "f(root) = " << f(x2) << endl;

    return x2;
}

int main()
{
    int x;

    cout << "Numerical Analysis - Root Finding Methods\n";
    cout << "Function: f(x) = e^(-x) * cos(x) - x^3 + 2\n\n";

    while (true)
    {
        cout << "Enter the method you want to use:" << endl;
        cout << "1. Bisection Method" << endl;
        cout << "2. Fixed-Point Iteration" << endl;
        cout << "3. Newton-Raphson Method" << endl;
        cout << "4. Secant Method" << endl;
        cout << "Choice: ";
        cin >> x;

        if (x == 1)
        {
            bisection();
        }
        else if (x == 2)
        {
            fixedPoint();
        }
        else if (x == 3)
        {
            newtonRaphson();
        }
        else if (x == 4)
        {
            secant();
        }
        else
        {
            cout << "Invalid choice. Please choose 1, 2, 3, or 4." << endl;
        }

        cout << "\nDo you want to use another method? (1 for yes, any other number to exit): ";
        cin >> x;

        if (x == 1)
        {
            cout << endl;
            continue;
        }
        else
        {
            break;
        }
    }

    return 0;
}
