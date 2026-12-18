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

// Verify root by substituting into f(x) and printing Absolute & Relative Error
void printVerification(double root, double prevRoot, int iterUsed)
{
    double fx = f(root);
    double absErr = fabs(root - prevRoot);
    double relErr = (root != 0.0) ? (absErr / fabs(root)) : 0.0;

    cout << "\n--- Root Check & Error Summary ---\n";
    cout << "Approximate root after " << iterUsed << " iterations: " << root << endl;
    cout << "Check f(root) = " << fx << endl;
    cout << "Absolute Error |x_n - x_(n-1)| = " << absErr << endl;
    cout << "Relative Error |x_n - x_(n-1)| / |x_n| = " << relErr
        << " (" << (relErr * 100.0) << "%)" << endl;
}

double bisection(int precision)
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

    if (iterations <= 0 || tol < 0 || a == b)
    {
        cout << "\nInvalid input." << endl;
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
    int used = 0;

    cout << fixed << setprecision(precision);
    cout << "\nIter\ta\t\tb\t\tc\t\tf(a)\t\tf(b)\t\tf(c)\t\tError\t\tUpdate\n";

    for (int i = 1; i <= iterations; i++)
    {
        used = i;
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

        if (i < iterations)
        {
            prevC = c;
        }
    }

    printVerification(c, prevC, used);
    return c;
}

double falsePosition(int precision)
{
    double a, b, tol;
    int iterations;

    cout << "\n--- False Position Method (Regula Falsi) ---\n";
    cout << "Enter lower bound (a): ";
    cin >> a;

    cout << "Enter upper bound (b): ";
    cin >> b;

    cout << "Enter number of iterations: ";
    cin >> iterations;

    cout << "Enter tolerance (0 to run all iterations): ";
    cin >> tol;

    if (iterations <= 0 || tol < 0 || a == b)
    {
        cout << "\nInvalid input." << endl;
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
    int used = 0;

    cout << fixed << setprecision(precision);
    cout << "\nIter\ta\t\tb\t\tc\t\tf(a)\t\tf(b)\t\tf(c)\t\tError\t\tUpdate\n";

    for (int i = 1; i <= iterations; i++)
    {
        double denom = fb - fa;
        if (fabs(denom) < 1e-12)
        {
            cout << "\nDivision by zero error: f(b) - f(a) is too close to 0." << endl;
            break;
        }

        used = i;
        c = b - (fb * (b - a)) / denom;
        double fc = f(c);
        double err = (i == 1) ? fabs(c - a) : fabs(c - prevC);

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

        if (i < iterations)
        {
            prevC = c;
        }
    }

    printVerification(c, prevC, used);
    return c;
}

double newtonRaphson(int precision)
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

    if (iterations <= 0 || tol < 0)
    {
        cout << "\nInvalid input." << endl;
        return 0;
    }

    double x1 = x0;
    double prevX = x0;
    int used = 0;

    cout << fixed << setprecision(precision);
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

        used = i;
        prevX = x0;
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

    printVerification(x1, prevX, used);
    return x1;
}

double secant(int precision)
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

    if (iterations <= 0 || tol < 0 || x0 == x1)
    {
        cout << "\nInvalid input." << endl;
        return 0;
    }

    double x2 = x1;
    double prevX = x1;
    double fx0 = f(x0);
    double fx1 = f(x1);
    int used = 0;

    cout << fixed << setprecision(precision);
    cout << "\nIter\tx_(n-1)\t\tx_n\t\tf(x_(n-1))\tf(x_n)\t\tx_(n+1)\t\tError\n";

    for (int i = 1; i <= iterations; i++)
    {
        double denom = fx1 - fx0;

        if (fabs(denom) < 1e-12)
        {
            cout << "\nDivision by zero error: f(x1) - f(x0) is too close to 0 at iteration " << i << "." << endl;
            break;
        }

        used = i;
        prevX = x1;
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

    printVerification(x2, prevX, used);
    return x2;
}

int main()
{
    int x;
    int precision;

    cout << "Numerical Analysis - Root Finding Methods\n";
    cout << "Function: f(x) = e^(-x) * cos(x) - x^3 + 2\n\n";

    cout << "Enter decimal places after the dot (setprecision, e.g. 6): ";
    cin >> precision;
    if (precision < 1 || precision > 15)
    {
        precision = 6;
    }

    while (true)
    {
        cout << "\nEnter the method you want to use:" << endl;
        cout << "1. Bisection Method" << endl;
        cout << "2. False Position Method (Regula Falsi)" << endl;
        cout << "3. Newton-Raphson Method" << endl;
        cout << "4. Secant Method" << endl;
        cout << "Choice: ";
        cin >> x;

        if (x == 1)
        {
            bisection(precision);
        }
        else if (x == 2)
        {
            falsePosition(precision);
        }
        else if (x == 3)
        {
            newtonRaphson(precision);
        }
        else if (x == 4)
        {
            secant(precision);
        }
        else
        {
            cout << "Invalid choice. Please choose 1, 2, 3, or 4." << endl;
        }

        cout << "\nDo you want to use another method? (1 for yes, any other number to exit): ";
        cin >> x;

        if (x == 1)
        {
            continue;
        }
        else
        {
            break;
        }
    }

    return 0;
}
