/**
 * Java Constant Naming Convention: UPPER_SNAKE_CASE
 * Rules: ALL_CAPS with underscores, static final, math/configuration values
 */
package com.example.naming.conventions;

/** Mathematical and geometric constants. */
class MathematicalConstants {

    /** Pi constant, approximately 3.14159... */
    public static final double PI = 3.141592653589793;

    /** Euler's number, approximately 2.71828... */
    public static final double E = 2.718281828459045;

    /** Golden ratio, approximately 1.61803... */
    public static final double GOLDEN_RATIO = 1.618033988749895;

    /** Square root of 2, approximately 1.41421... */
    public static final double SQRT_2 = 1.4142135623730951;

    /** Square root of 3, approximately 1.73205... */
    public static final double SQRT_3 = 1.7320508075688772;

    /** Speed of light in vacuum (m/s) */
    public static final double SPEED_OF_LIGHT = 299792458.0;

    /** Planck's constant (J·s) */
    public static final double PLANCK_CONSTANT = 6.62607015e-34;

    /** Gravitational constant (m³ kg⁻¹ s⁻²) */
    public static final double GRAVITATIONAL_CONSTANT = 6.67430e-11;

    /** Avogadro's number (mol⁻¹) */
    public static final long AVOGADRO_NUMBER = 602214076L;

    /** Mathematical constant e approximation */
    public static final float MATH_E = 2.7182818f;

    /** Mathematical constant pi approximation */
    public static final float PI_APPROX = 3.14f;

    /** Default timeout in milliseconds */
    public static final long DEFAULT_TIMEOUT_MS = 30000L;

    /** Maximum array size limit */
    public static final int MAX_ARRAY_SIZE = 1000000;

    /** Default buffer size for I/O operations */
    public static final int IO_BUFFER_SIZE = 8192;

    /** Default chunk size for file transfers */
    public static final long FILE_CHUNK_SIZE = 1024L;

    /** Maximum recursion depth */
    public static final int MAX_RECURSION_DEPTH = 1000;

    /** Default thread pool size */
    public static final int DEFAULT_THREAD_POOL_SIZE = Runtime.getRuntime().availableProcessors();

    /** Minimum portfolio size */
    public static final int MIN_PORTFOLIO_SIZE = 1;

    /** Maximum portfolio size */
    public static final int MAX_PORTFOLIO_SIZE = 1000000;

    /** Interest rate percentage (annual) */
    public static final double DEFAULT_INTEREST_RATE = 0.05;

    /** Inflation rate percentage */
    public static final double INFLATION_RATE = 0.03;

    /** Tax rate percentage */
    public static final double TAX_RATE = 0.20;

    /** Maximum length for a username */
    public static final int MAX_USERNAME_LENGTH = 32;

    /** Minimum length for a password */
    public static final int MIN_PASSWORD_LENGTH = 8;

    /** Default maximum number of retry attempts */
    public static final int MAX_RETRY_ATTEMPTS = 3;

    /** Default backoff delay in milliseconds between retries */
    public static final long RETRY_BACKOFF_DELAY_MS = 1000L;

    /** Whether logging is enabled by default */
    public static final boolean LOGGING_ENABLED = true;

    /** Whether Tracing is enabled by default */
    public static final boolean TRACING_ENABLED = false;

    /** Default maximum connection pool size */
    public static final int MAX_CONNECTION_POOL_SIZE = 50;

    /** Default connection timeout in seconds */
    public static final int CONNECTION_TIMEOUT_SEC = 30;

    /** Default read timeout in seconds */
    public static final int READ_TIMEOUT_SEC = 60;

    /** Default write timeout in seconds */
    public static final int WRITE_TIMEOUT_SEC = 60;

    /** Maximum number of items in a collection */
    public static final int MAX_COLLECTION_SIZE = 10000;

    /** Default load factor for hash maps */
    public static final float HASH_MAP_LOAD_FACTOR = 0.75f;
}